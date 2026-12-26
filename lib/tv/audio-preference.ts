const TV_AUDIO_PREFIX = "topspot_tv_audio_";

export type TvAudioPreference = "display-only" | "audio";

function storageKey(partyId: string) {
  return `${TV_AUDIO_PREFIX}${partyId}`;
}

export function readTvAudioPreference(partyId: string): TvAudioPreference | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.sessionStorage.getItem(storageKey(partyId));
    if (value === "display-only" || value === "audio") return value;
    return null;
  } catch {
    return null;
  }
}

export function writeTvAudioPreference(
  partyId: string,
  preference: TvAudioPreference,
) {
  try {
    window.sessionStorage.setItem(storageKey(partyId), preference);
  } catch {
    // ignore
  }
}