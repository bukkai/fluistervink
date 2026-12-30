<script lang="ts">
  // Engelse versie van HowItWorks.svelte (ontwikkeloptie "English",
  // docs/plannen/plan-engels.md). Een wijziging aan de Nederlandse pagina hoort in
  // dezelfde PR ook hier. Houd de trilpatronen gelijk met feedback.ts.
  import { devOptionOn } from '../settings/devOptions';
  import { isAndroidApp, isIosApp, nativeCan } from '../native';
  import { tuintelAvailable } from '../session/tuintelling';

  // Garden count: only when available (dev option, or around the count weekend)
  const tuintel = tuintelAvailable(Date.now(), devOptionOn('tuintelling'));
</script>

<a class="back" href="#/">Back</a>
<h2 class="page-title">How does it work?</h2>

<section class="card">
  <div class="card-body">
    <h3>Why Fluistervink?</h3>
    <p>
      Every observation that ends up on waarneming.nl counts. Researchers and conservationists use
      them to follow how birds are doing. That way, as a birder, you contribute to science (citizen
      science).
    </p>
    <p>
      But typing everything in by hand afterwards is dull and takes a lot of time, so it often
      doesn’t happen. With Fluistervink you just say what you see or hear as you go, and a birding
      buddy takes the notes. You keep watching and listening; at home your list is ready.
    </p>
  </div>
</section>

<section class="card">
  <div class="card-body">
    <h3>Speaking</h3>
    <p>
      Tap "Start birding". When you see or hear something, tap the microphone button at the bottom
      (or hold it) and say it as you would to a fellow birder:
    </p>
    <ul class="examples">
      <li>"six woodpigeons flying over"</li>
      <li>"chaffinch calling"</li>
      <li>"estimate five hundred starlings"</li>
      <li>"possibly a little bittern" (becomes uncertain)</li>
      <li>"willow warbler or chiffchaff" (at home you choose with one tap)</li>
      <li>"buzzard flying over, five hundred metres south of here"</li>
      <li>"two roe deer in the meadow" or "a red admiral"</li>
    </ul>
    <p>
      Scientific names work too. Several species at once is fine: "six woodpigeons and a chaffinch"
      becomes two observations. A recording stops by itself after three minutes. Besides birds you
      can also log mammals, reptiles and amphibians, butterflies and dragonflies; if you only want
      birds, switch that off in Settings.
    </p>
    <p>
      With a distance and a compass direction, the app puts the bird on the map itself. If you only
      say "on the other side of the river", it becomes uncertain and you place it on the map at
      home.
    </p>
    {#if isAndroidApp}
      <p>
        In the Android app the volume button can also start and stop a recording (you can switch
        that off in Settings). Switch on "Keep the screen on" in Settings and the screen won’t turn
        off by itself during a session, so the volume button keeps working. Or switch on "Record
        with the screen off": then the volume button also works with the screen off and the phone in
        your pocket, and Continuous listening keeps going. Below it you can also let the button on
        your earbuds start and stop a recording (in the latest version of the app). Quick start:
        press and hold the Fluistervink icon and choose "Start birding".
      </p>
      {#if nativeCan('oortjesMicrofoon')}
        <p>
          Recording with the microphone of your earbuds is also possible, as a choice in Settings
          (in the latest version of the app). It works best indoors and without wind; outdoors the
          phone usually understands you better. With Continuous listening and with the screen off,
          the phone always listens. If your earbuds disconnect during a session, you feel four
          buzzes and the phone takes over.
        </p>
      {/if}
    {/if}
  </div>
</section>

<section class="card">
  <div class="card-body">
    <h3>Corrections</h3>
    <p>Just say it:</p>
    <ul class="examples">
      <li>"no, brambling instead of chaffinch"</li>
      <li>"three more"</li>
      <li>"delete the last one"</li>
      <li>"undo"</li>
    </ul>
    <p>At home, tap an observation to edit it, copy it or move its location.</p>
    <p>
      A nest or roost not everyone needs to see? Say "hide that one", "embargo that one until 1
      March", or "hide all the previous ones". On waarneming.nl it is then hidden, or only shows up
      later. Such an observation doesn't go to eBird or Vogelchecklist.
    </p>
  </div>
</section>

<section class="card">
  <div class="card-body">
    <h3>Buzzes</h3>
    <p>
      So you don’t have to look at the screen. A very short tap at the start and end of the
      recording, then:
    </p>
    <dl>
      <dt>One short buzz</dt>
      <dd>Saved.</dd>
      <dt>Short, long</dt>
      <dd>Saved, but uncertain. Check it at home.</dd>
      <dt>Two short</dt>
      <dd>Not understood, nothing saved. Say it again.</dd>
      <dt>Long, short</dt>
      <dd>
        Kept, but there’s no signal. Just keep birding: as soon as there’s a connection again, the
        app processes everything by itself, in the order you said it. Even "no, brambling" still
        works then. If you had to wait more than a minute, you get one short buzz once everything is
        in, not one per observation.
      </dd>
      <dt>Three short</dt>
      <dd>
        Something went wrong that waiting won’t fix. The recording is kept: later, tap "Retry" under
        "Voice notes". If this buzz comes right after pressing, the microphone didn’t switch on.
      </dd>
    </dl>
    <p>
      With Continuous listening: one long buzz when it pauses (another app or a phone call, screen
      locked without "Record with the screen off", earbuds out), two long when it has stopped. That
      also happens when you’ve already spoken for 5 hours that day, the daily maximum, or when the
      microphone won’t switch on any more; the screen then says why. Without signal it simply keeps
      listening; after 2 hours without signal you also get two long buzzes, but then it carries on.
      If Continuous listening hears mostly talking and no birds for a while (a conversation next to
      you), you get one message on the screen with a long, short, long buzz; stop listening yourself
      when you are doing something else.
    </p>
    {#if isAndroidApp}
      <p>
        While a session is running, there’s a notification at the top and the app keeps working with
        the screen off. Do let go of the button first: turning the screen off while speaking stops
        the recording, except with "Record with the screen off". With that on, you feel two quick
        taps when the volume button starts a recording and one firm buzz when it stops, even with
        the phone in your pocket.
      </p>
    {:else if !isIosApp}
      <p>
        Feel nothing? Switch on touch vibration in your phone’s settings. The app only buzzes while
        it’s on screen; on an iPhone not at all.
      </p>
    {/if}
  </div>
</section>

<section class="card">
  <div class="card-body">
    <h3>At home</h3>
    <p>
      After "Stop", the uncertain observations are at the top, one by one, with the recording. What
      the app didn’t understand is there too, with the recording: if there was a bird in it after
      all, turn it into an observation with one tap and choose the species. What you corrected by
      voice along the way is marked "Changed by voice", with what it was before: so you can see
      whether the correction landed on the right observation. Then "All correct" gets the session
      ready. Under Sessions you export everything that’s ready in one file for waarneming.nl.
    </p>
    <p>
      Do you use eBird too? Then switch on "I use eBird" in Settings. After stopping, the app asks
      whether you recorded everything you could identify, and the session gets a card for exporting
      it as a checklist, with the duration and distance. Under Sessions you export all reviewed
      sessions in one file for eBird.
    </p>
    <p>
      Do you keep lists on Vogelchecklist, a Dutch website? Then switch on "I use Vogelchecklist" in
      Settings. Under Sessions you tick which sessions become one list together, for example a few
      days on Texel, and upload the file to a new checklist. Uncertain observations are left out.
    </p>
    <p>Everything is only on your phone: make a backup in Settings now and then.</p>
  </div>
</section>

{#if tuintel}
  <section class="card">
    <div class="card-body">
      <h3>Garden count</h3>
      <p>
        For the Dutch Garden Bird Count (Tuinvogeltelling): half an hour of counting what is in your
        garden. On the start screen tap "Garden count", put the phone by the window and tap "Start
        counting". The microphone then stays on for half an hour; you don't need to press anything.
        Turn off the radio or TV for a moment: the app hears everything that is said.
      </p>
      <p>
        Say how many you see now: "three great tits now", "two blackbirds again". If there are fewer
        or they fly off, you don't need to do anything: per species the highest number you named at
        once is what counts. Misheard? Say "no, one blackbird". Birds that only fly over don't
        count.
      </p>
      <p>
        With five minutes left you get two medium buzzes, after half an hour three long ones, and
        then the count stops by itself. The highest number per species is then ready, in the order
        of the form. Copy it over with "Open the count form"; you fill in your address and the
        number of counters there yourself. Fluistervink sends nothing to Vogelbescherming.
      </p>
    </div>
  </section>
{/if}

<section class="card">
  <div class="card-body">
    <h3>Giving feedback</h3>
    <p>
      Noticed something about the app? Type it under <a href="#feedback">Feedback</a>: the developer
      will read it.
    </p>
  </div>
</section>

<section class="card">
  <div class="card-body">
    <h3>What AI does</h3>
    <p>
      A program from Mistral (a French company) turns your recording into text. Then Claude, the AI
      from Anthropic, works out what you mean. It only picks from a fixed list of species found in
      the Netherlands (birds, and other animals if you have that switched on), so it can’t make up
      species. If the app is torn between a few species, it first listens to your recording once
      more by itself. When in doubt, for a very rare species, or for a recording with hardly any
      words, the observation becomes uncertain.
    </p>
    <p>
      AI makes mistakes. So always review your observations before you submit them. And Fluistervink
      doesn’t identify birds by their sound (like Merlin does): it only processes what
      <em>you</em> say.
    </p>
    <p>
      What happens to your recordings and locations is explained under
      <a href="#privacy">Privacy</a>.
    </p>
  </div>
</section>

<style>
  section + section {
    margin-top: 0.75rem;
  }

  h3 {
    margin: 0 0 0.4rem;
    font-size: 1rem;
  }

  p,
  ul,
  dl {
    margin: 0;
  }

  * + p,
  * + ul {
    margin-top: 0.5rem;
  }

  ul {
    padding-left: 1.2rem;
  }

  li + li {
    margin-top: 0.3rem;
  }

  .examples {
    font-style: italic;
  }

  dt {
    margin-top: 0.6rem;
    font-weight: 600;
  }

  dd {
    margin: 0.1rem 0 0;
  }

  a {
    color: inherit;
  }
</style>
