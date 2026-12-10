"""Zet een getraind model klaar voor de proef in de Android-app.

Schrijft naar android/app/src/debug/assets/wekwoord/ van de app (niet in git;
alleen in debug-builds, dus nooit in een AAB voor Play):
- melspectrogram.tflite en embedding_model.tflite (de vaste kenmerkmodellen
  van openWakeWord);
- fluistervink.bin: de gewichten van onze classifier, zodat de app hem zonder
  extra runtime in gewoon Java kan doorrekenen (Wekwoord.java).

En voor de tests in de app (android/app/src/androidTest/assets/wekwoord/ en
android/app/src/test/resources/wekwoord/, ook niet in git):
- proef.pcm: ruis, een synthetisch "Fluistervink" van een aparte stem, ruis
  (16 kHz, 16 bit, little-endian);
- proef.json: de scores die openWakeWord in Python daarop geeft, per 80 ms,
  zoals de app doorlopend luistert;
- classifier.json: willekeurige kenmerken met de score van het ONNX-model.

Gebruik (vanuit wakeword/):
    .venv/bin/python naar_app.py --model modellen/meer_positief.onnx --app ../../fluistervink
"""

import argparse
import json
import shutil
import struct
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
import openwakeword
from openwakeword.utils import AudioFeatures
from scipy.io import wavfile

HIER = Path(__file__).parent
STAP = 1280  # 80 ms


def gewichten(model_pad):
    m = onnx.load(model_pad)
    w = {t.name: onnx.numpy_helper.to_array(t).astype(np.float32) for t in m.graph.initializer}
    breed, invoer = w["net.2.weight"].shape
    stappen = 16
    dim = invoer // stappen
    kop = struct.pack("<4sIII", b"FVK1", stappen, dim, breed)
    delen = [
        w["net.2.weight"],
        w["net.2.bias"],
        w["net.3.weight"],
        w["net.3.bias"],
        w["net.6.weight"],
        w["net.6.bias"],
        w["net.7.weight"],
        w["net.7.bias"],
        w["net.9.weight"],
        w["net.9.bias"],
    ]
    return kop + b"".join(d.astype("<f4").tobytes() for d in delen), stappen, dim


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model", default="modellen/meer_positief.onnx")
    p.add_argument("--app", required=True, help="map van de app-repo")
    p.add_argument("--proef", default=None, help="wav met Fluistervink (standaard een aparte stem)")
    a = p.parse_args()

    app = Path(a.app)
    assets = app / "android/app/src/debug/assets/wekwoord"
    test_assets = app / "android/app/src/androidTest/assets/wekwoord"
    unit = app / "android/app/src/test/resources/wekwoord"
    for d in (assets, test_assets, unit):
        d.mkdir(parents=True, exist_ok=True)

    bron = Path(openwakeword.__file__).parent / "resources/models"
    for naam in ("melspectrogram.tflite", "embedding_model.tflite"):
        shutil.copy(bron / naam, assets / naam)
    data, stappen, dim = gewichten(a.model)
    (assets / "fluistervink.bin").write_bytes(data)
    (unit / "fluistervink.bin").write_bytes(data)
    print(f"model {a.model}: {stappen}×{dim}, {len(data)} bytes")

    sessie = ort.InferenceSession(a.model)

    # Classifier los: willekeurige kenmerken in het bereik van echte embeddings
    rnd = np.random.default_rng(3)
    x = rnd.normal(0, 8, (5, stappen, dim)).astype(np.float32)
    s = sessie.run(None, {"kenmerken": x})[0][:, 0]
    (unit / "classifier.json").write_text(
        json.dumps({"kenmerken": x.tolist(), "scores": s.astype(float).tolist()})
    )

    # Doorlopend, zoals de app: per 80 ms een score
    if a.proef:
        wav = Path(a.proef)
    else:
        wav = sorted((HIER / "data/positief").glob("*ronnie*.wav"))[0]
    hz, spraak = wavfile.read(wav)
    assert hz == 16000, hz
    spraak = spraak.astype(np.float32)
    if spraak.dtype != np.int16 and np.abs(spraak).max() <= 1.0:
        spraak *= 32767
    ruis = np.random.default_rng(5).normal(0, 60, 16000 * 2).astype(np.float32)
    x = np.concatenate([ruis, spraak, ruis]).clip(-32768, 32767).astype(np.int16)
    x = x[: len(x) // STAP * STAP]
    (test_assets / "proef.pcm").write_bytes(x.astype("<i2").tobytes())

    af = AudioFeatures(inference_framework="onnx")
    # Zelfde begin als de app: mel-buffer met enen, embeddings pas na 16 echte stappen
    af.feature_buffer = np.zeros((0, dim), np.float32)
    scores = []
    for i in range(0, len(x), STAP):
        af(x[i : i + STAP])
        if af.feature_buffer.shape[0] >= stappen:
            f = af.get_features(stappen).astype(np.float32)
            scores.append(float(sessie.run(None, {"kenmerken": f})[0][0, 0]))
        else:
            scores.append(None)
    (test_assets / "proef.json").write_text(json.dumps({"bron": wav.name, "scores": scores}))
    hoogste = max(s for s in scores if s is not None)
    print(f"proef {wav.name}: {len(x) / 16000:.1f} s, hoogste score {hoogste:.3f}")


if __name__ == "__main__":
    main()
