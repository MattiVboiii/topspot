import { afterEach, describe, expect, it, vi } from "vitest";
import { spotifyTvPlaybackMaybeSupported } from "./spotify-tv-support";

describe("spotifyTvPlaybackMaybeSupported", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns true when requestMediaKeySystemAccess exists", () => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("navigator", {
      requestMediaKeySystemAccess: () => Promise.resolve({}),
    });
    vi.stubGlobal("HTMLMediaElement", {
      prototype: {},
    });
    expect(spotifyTvPlaybackMaybeSupported()).toBe(true);
  });

  it("returns false without EME APIs", () => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("HTMLMediaElement", {
      prototype: {},
    });
    expect(spotifyTvPlaybackMaybeSupported()).toBe(false);
  });
});