/**
 * Base64 naar bytes. `Uint8Array.fromBase64` waar de browser of WebView dat
 * kent, anders `atob` met een lus over een vooraf gemaakte `Uint8Array`.
 * Niet `Uint8Array.from(atob(…), …)`: die roept per byte een functie aan en
 * deed over 7,5 MB ruim drie seconden (een back-up kan honderden MB zijn).
 * Ook niet `fetch` op een data-URL: de CSP staat in `connect-src` alleen de
 * eigen site toe.
 */
export function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const native = (Uint8Array as { fromBase64?: (s: string) => Uint8Array<ArrayBuffer> }).fromBase64;
  if (native) return native(base64);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
