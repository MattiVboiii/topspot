/** Spotify Web Playback SDK needs Encrypted Media Extensions (often missing on old TV browsers). */
export function spotifyTvPlaybackMaybeSupported(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const nav = navigator as Navigator & {
    requestMediaKeySystemAccess?: (
      keySystem: string,
      supportedConfigurations: unknown[],
    ) => Promise<unknown>;
  };
  if (typeof nav.requestMediaKeySystemAccess === "function") {
    return true;
  }
  const proto = HTMLMediaElement.prototype as HTMLMediaElement & {
    setMediaKeys?: (mediaKeys: unknown) => Promise<void>;
  };
  return typeof proto.setMediaKeys === "function";
}