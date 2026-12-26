"use client";

import {
  readTvAudioPreference,
  writeTvAudioPreference,
  type TvAudioPreference,
} from "@/lib/tv/audio-preference";
import { spotifyTvPlaybackMaybeSupported } from "@/lib/tv/spotify-tv-support";
import type { Party } from "@/lib/types/party";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSpotifyPlayer } from "./use-spotify-player";

type AuthState = "unknown" | "in" | "out";

export type TvAudioPromptState =
  | "prompt"
  | "activating"
  | "fallback"
  | "hidden";

type Labels = {
  signInRequired: string;
  notController: string;
  unsupportedBrowser: string;
  connectFailed: string;
  premiumRequired: string;
  authFailed: string;
};

type Options = {
  party: Party | null;
  labels: Labels;
};

export function useTvDisplayAudio({ party, labels }: Options) {
  const partyId = party ? party.id : null;
  const [authState, setAuthState] = useState<AuthState>("unknown");
  const [sessionSpotifyId, setSessionSpotifyId] = useState<string | null>(null);
  const [preference, setPreference] = useState<TvAudioPreference | null>(null);
  const [preferencePartyId, setPreferencePartyId] = useState<string | null>(
    null,
  );
  const [sdkRequested, setSdkRequested] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const linkedRef = useRef(false);

  if (partyId && partyId !== preferencePartyId) {
    const stored = readTvAudioPreference(partyId);
    setPreferencePartyId(partyId);
    setPreference(stored);
    setSdkRequested(stored === "audio");
    setLinkError(null);
  }

  if (!partyId && preferencePartyId) {
    setPreferencePartyId(null);
    setPreference(null);
    setSdkRequested(false);
    setLinkError(null);
  }

  useEffect(() => {
    linkedRef.current = false;
  }, [partyId]);

  const playbackControllerId = party
    ? party.playbackSpotifyId || party.hostSpotifyId
    : null;
  const isController = Boolean(
    party &&
      sessionSpotifyId &&
      playbackControllerId &&
      sessionSpotifyId === playbackControllerId,
  );

  const audioActive = preference === "audio" && isController && Boolean(partyId);
  const playerEnabled = audioActive;

  const {
    deviceId: browserDeviceId,
    ready: playerReady,
    error: playerError,
    status: playerStatus,
    paused: sdkPaused,
    isActiveDevice: sdkActiveDevice,
    positionMs,
  } = useSpotifyPlayer(playerEnabled, partyId || "");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data: { authenticated?: boolean; spotifyId?: string }) => {
        if (cancelled) return;
        setAuthState(data.authenticated ? "in" : "out");
        setSessionSpotifyId(data.spotifyId || null);
      })
      .catch(() => {
        if (!cancelled) setAuthState("out");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!audioActive || !playerReady || !browserDeviceId || !partyId) return;
    if (linkedRef.current) return;
    linkedRef.current = true;
    void fetch(`/api/parties/${partyId}/control`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "link-device",
        deviceId: browserDeviceId,
      }),
    }).then(async (res) => {
      const data = (await res.json()) as { linked?: boolean; error?: string };
      if (res.ok && data.linked) {
        setLinkError(null);
        return;
      }
      if (!res.ok) {
        setLinkError(data.error || labels.connectFailed);
      }
    });
  }, [
    audioActive,
    playerReady,
    browserDeviceId,
    partyId,
    labels.connectFailed,
  ]);

  const playerFailureMessage = useMemo(() => {
    if (!playerError) return null;
    if (playerStatus === "auth_error" || playerStatus === "token_error") {
      return labels.authFailed;
    }
    if (playerStatus === "account_error") {
      return labels.premiumRequired;
    }
    if (playerStatus === "init_error") {
      return labels.unsupportedBrowser;
    }
    return labels.connectFailed;
  }, [
    playerError,
    playerStatus,
    labels.authFailed,
    labels.premiumRequired,
    labels.unsupportedBrowser,
    labels.connectFailed,
  ]);

  const preflightFailureMessage = useMemo(() => {
    if (preference !== "audio") return null;
    if (!spotifyTvPlaybackMaybeSupported()) return labels.unsupportedBrowser;
    if (authState === "out") return labels.signInRequired;
    if (authState === "in" && party && !isController) {
      return labels.notController;
    }
    return null;
  }, [
    preference,
    authState,
    party,
    isController,
    labels.unsupportedBrowser,
    labels.signInRequired,
    labels.notController,
  ]);

  const fallbackMessage =
    linkError || playerFailureMessage || preflightFailureMessage;

  const promptState = useMemo((): TvAudioPromptState => {
    if (!party || !party.isActive) return "hidden";
    if (preference === "display-only") return "hidden";
    if (preference === null) return "prompt";
    if (fallbackMessage) return "fallback";
    if (audioActive && playerReady && (sdkActiveDevice || !playerError)) {
      return "hidden";
    }
    return "activating";
  }, [
    party,
    preference,
    fallbackMessage,
    audioActive,
    playerReady,
    sdkActiveDevice,
    playerError,
  ]);

  const chooseDisplayOnly = useCallback(() => {
    if (!partyId) return;
    writeTvAudioPreference(partyId, "display-only");
    setPreference("display-only");
    setLinkError(null);
  }, [partyId]);

  const chooseTvAudio = useCallback(() => {
    if (!partyId) return;
    setLinkError(null);

    if (!spotifyTvPlaybackMaybeSupported()) {
      writeTvAudioPreference(partyId, "audio");
      setPreference("audio");
      return;
    }
    if (authState === "out" || (authState === "in" && !isController)) {
      writeTvAudioPreference(partyId, "audio");
      setPreference("audio");
      return;
    }

    writeTvAudioPreference(partyId, "audio");
    setPreference("audio");
    setSdkRequested(true);
    linkedRef.current = false;
  }, [partyId, authState, isController]);

  const dismissFallbackToDisplayOnly = useCallback(() => {
    chooseDisplayOnly();
  }, [chooseDisplayOnly]);

  return {
    promptState,
    fallbackMessage,
    chooseDisplayOnly,
    chooseTvAudio,
    dismissFallbackToDisplayOnly,
    playerStatus,
    audioActive,
    isController,
    sdkPaused,
    positionMs,
    sdkActiveDevice,
    browserDeviceId,
    playerReady,
    sdkRequested,
  };
}