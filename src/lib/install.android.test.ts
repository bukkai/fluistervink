import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { register } from './install';
import { logEvent } from './log';
import { playIntegrityToken } from './native';

// Aanmelden in de Android-app: eerst Play Integrity, en als Google niet (op
// tijd) antwoordt, Turnstile. Proxy, Google en Turnstile zijn nagebootst.

vi.mock('./log', () => ({ logEvent: vi.fn() }));
vi.mock('./native', () => ({
  isAndroidApp: true,
  isIosApp: false,
  // Google antwoordt nooit
  playIntegrityToken: vi.fn(() => new Promise(() => {})),
}));

let posts: unknown[];

beforeEach(() => {
  localStorage.clear();
  posts = [];
  window.turnstile = {
    render: (_container, options) => {
      setTimeout(() => (options.callback as (token: string) => void)('turnstile-token'));
      return 'widget';
    },
    remove: () => {},
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: RequestInit = {}) => {
      if (init.method === 'POST') {
        posts.push(JSON.parse(String(init.body)));
        return Response.json({ token: 'i1.token', tester: 'app-3f9a2b1c' });
      }
      return Response.json({ turnstileSiteKey: 'site-key', playProjectNumber: '123' });
    }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete window.turnstile;
});

describe('aanmelden in de Android-app', () => {
  it('wacht niet eindeloos op Google: na 15 s Turnstile', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const registered = register();
    // Eerst moet de vraag aan Google gesteld zijn (de hash van het id gaat buiten de timers om)
    await vi.waitFor(() => expect(playIntegrityToken).toHaveBeenCalled());
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await registered).toEqual({ token: 'i1.token', tester: 'app-3f9a2b1c' });
    expect(posts).toEqual([expect.objectContaining({ turnstile: 'turnstile-token' })]);
    expect(logEvent).toHaveBeenCalledWith('install_failed', { via: 'play', error: 'te traag' });
  });
});
