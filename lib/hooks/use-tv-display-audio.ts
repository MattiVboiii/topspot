"use client";

import {
  readTvAudioPreference,
  writeTvAudioPreference,
  type TvAudioPreference,
} from "@/lib/tv/audio-preference";
import { spotifyTvPlaybackMaybeSupported } from "@/lib/tv/spotify-tv-support";
import type { Party } from "@/lib/types/party";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSpotifyPlayer } from "./use-spotify-player";

type AuthState = "unknown" | "in" | "out";

export type TvAudioPromptState =
  | "prompt"
  | "activating"
  | "fallback"
  | "hidden";

type TvDeviceLinkState = "idle" | "pending" | "linked" | "failed";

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

const LINK_RETRY_MS = 3_000;
const LINK_TIMEOUT_MS = 45_000;

const BLOCKING_PLAYER_STATUSES = new Set([
  "token_error",
  "auth_error",
  "account_error",
  "init_error",
  "connect_failed",
  "error",
]);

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
  const [deviceLinkState, setDeviceLinkState] =
    useState<TvDeviceLinkState>("idle");

  if (partyId && partyId !== preferencePartyId) {
    const stored = readTvAudioPreference(partyId);
    setPreferencePartyId(partyId);
    setPreference(stored);
    setSdkRequested(stored === "audio");
    setLinkError(null);
    setDeviceLinkState("idle");
  }

  if (!partyId && preferencePartyId) {
    setPreferencePartyId(null);
    setPreference(null);
    setSdkRequested(false);
    setLinkError(null);
    setDeviceLinkState("idle");
  }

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
    if (!audioActive || !playerReady || !browserDeviceId || !partyId) {
      return;
    }

    let cancelled = false;
    let retryTimer: number | undefined;
    const startedAt = Date.now();

    async function checkDeviceStatus(): Promise<boolean> {
      const res = await fetch(`/api/parties/${partyId}/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "device-status",
          deviceId: browserDeviceId,
        }),
      });
      const data = (await res.json()) as { linked?: boolean; error?: string };
      if (cancelled) return false;
      if (res.ok && data.linked) {
        setDeviceLinkState("linked");
        setLinkError(null);
        return true;
      }
      return false;
    }

    async function attemptLink() {
      if (cancelled) return;
      setDeviceLinkState((state) =>
        state === "idle" || state === "pending" ? "pending" : state,
      );
      if (await checkDeviceStatus()) return;

      if (Date.now() - startedAt > LINK_TIMEOUT_MS) {
        setDeviceLinkState("failed");
        setLinkError(labels.connectFailed);
        return;
      }

      const res = await fetch(`/api/parties/${partyId}/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "link-device",
          deviceId: browserDeviceId,
        }),
      });
      const data = (await res.json()) as {
        linked?: boolean;
        pending?: boolean;
        error?: string;
      };
      if (cancelled) return;

      if (res.ok && data.linked) {
        setDeviceLinkState("linked");
        setLinkError(null);
        return;
      }

      if (!res.ok) {
        setDeviceLinkState("failed");
        setLinkError(data.error || labels.connectFailed);
        return;
      }

      setDeviceLinkState("pending");
      retryTimer = window.setTimeout(() => {
        void attemptLink();
      }, LINK_RETRY_MS);
    }

    void attemptLink();

    return () => {
      cancelled = true;
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
    };
  }, [
    audioActive,
    playerReady,
    browserDeviceId,
    partyId,
    labels.connectFailed,
  ]);

  const playerFailureMessage = useMemo(() => {
    if (!playerError || !BLOCKING_PLAYER_STATUSES.has(playerStatus)) {
      return null;
    }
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

  const linkFailureMessage =
    deviceLinkState === "failed" ? linkError : null;

  const fallbackMessage =
    preflightFailureMessage || playerFailureMessage || linkFailureMessage;

  const tvAudioLinked =
    deviceLinkState === "linked" ||
    (sdkActiveDevice && deviceLinkState !== "failed");

  const promptState = useMemo((): TvAudioPromptState => {
    if (!party || !party.isActive) return "hidden";
    if (preference === "display-only") return "hidden";
    if (preference === null) return "prompt";
    if (fallbackMessage) return "fallback";
    if (audioActive && tvAudioLinked) return "hidden";
    if (preference === "audio") return "activating";
    return "hidden";
  }, [party, preference, fallbackMessage, audioActive, tvAudioLinked]);

  const chooseDisplayOnly = useCallback(() => {
    if (!partyId) return;
    writeTvAudioPreference(partyId, "display-only");
    setPreference("display-only");
    setLinkError(null);
    setDeviceLinkState("idle");
  }, [partyId]);

  const chooseTvAudio = useCallback(() => {
    if (!partyId) return;
    setLinkError(null);
    setDeviceLinkState("idle");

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
    tvAudioLinked,
  };
}