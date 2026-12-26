"use client";

import { LocaleToggle } from "@/components/LocaleToggle";
import { CoverArt } from "@/components/party/CoverArt";
import { DisplayUpvoteToasts } from "@/components/party/DisplayUpvoteToasts";
import { QrCard } from "@/components/party/QrCard";
import { TvAudioPrompt } from "@/components/tv/TvAudioPrompt";
import { useDisplayUpvoteFeed } from "@/lib/hooks/use-display-upvote-feed";
import { useHostPlaybackSync } from "@/lib/hooks/use-host-playback-sync";
import { usePartyByCode } from "@/lib/hooks/use-party-by-code";
import { usePartyRealtime } from "@/lib/hooks/use-party-realtime";
import { usePlaybackNow } from "@/lib/hooks/use-playback-now";
import { useTvDisplayAudio } from "@/lib/hooks/use-tv-display-audio";
import { fill, useT } from "@/lib/i18n/LocaleProvider";
import { formatDuration } from "@/lib/party/codes";
import {
  isGuestOnline,
  nextQueueTrack,
  resolvePlaybackPosition,
} from "@/lib/party/queue";
import type { PartyTrack } from "@/lib/types/party";
import Link from "next/link";
import Script from "next/script";
import { useParams } from "next/navigation";
import { useLayoutEffect, useMemo } from "react";

function PlayingEqualizer({ active }: { active: boolean }) {
  if (!active) {
    return (
      <span aria-hidden className="tv-eq tv-eq--idle">
        <span className="tv-eq-bar" style={{ height: "35%" }} />
        <span className="tv-eq-bar" style={{ height: "55%" }} />
        <span className="tv-eq-bar" style={{ height: "40%" }} />
        <span className="tv-eq-bar" style={{ height: "50%" }} />
      </span>
    );
  }
  return (
    <span aria-hidden className="tv-eq">
      <span className="tv-eq-bar" style={{ height: "100%" }} />
      <span className="tv-eq-bar" style={{ height: "100%" }} />
      <span className="tv-eq-bar" style={{ height: "100%" }} />
      <span className="tv-eq-bar" style={{ height: "100%" }} />
    </span>
  );
}

function voteSizeClass(size: "sm" | "md" | "lg") {
  if (size === "lg") return "tv-vote-badge--lg";
  if (size === "sm") return "tv-vote-badge--sm";
  return "tv-vote-badge--md";
}

function VoteBadge({
  count,
  bumped,
  size = "md",
}: {
  count: number;
  bumped?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const bumpClass = bumped ? " tv-vote-bump" : "";
  return (
    <span
      className={`tv-vote-badge ${voteSizeClass(size)}${bumpClass}`}
    >
      <span aria-hidden>▲</span>
      <span className="tv-vote-count">{count}</span>
    </span>
  );
}

function UpcomingRow({
  tracks,
  bumpedIds,
}: {
  tracks: PartyTrack[];
  bumpedIds: ReadonlySet<string>;
}) {
  const t = useT();
  if (tracks.length === 0) return null;

  return (
    <div>
      <p className="tv-section-label">{t.display.comingUp}</p>
      <ul className="tv-queue-list">
        {tracks.map((track, index) => {
          const bumped = bumpedIds.has(track.id);
          const votes = track.upVoteCount != null ? track.upVoteCount : track.voteCount != null ? track.voteCount : 0;
          const rowClass = bumped ? "tv-queue-item tv-row-flash" : "tv-queue-item";
          return (
            <li key={track.id} className={rowClass}>
              <span className="tv-queue-index">{index + 1}</span>
              <CoverArt
                src={track.albumArtUrl}
                size={44}
                tvCompat
                className="tv-cover-queue"
              />
              <div className="tv-queue-text">
                <p className="tv-queue-name">{track.name}</p>
                <p className="tv-queue-artists">{track.artists}</p>
              </div>
              <VoteBadge count={votes} bumped={bumped} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function DisplayPartyPage() {
  const t = useT();
  const params = useParams<{ code: string }>();
  const code = (params.code || "").toUpperCase();
  const { partyMeta, loadError } = usePartyByCode(code, { mode: "display" });

  const {
    party,
    tracks,
    guests,
    error: realtimeError,
  } = usePartyRealtime(partyMeta ? partyMeta.id : null);
  const live = party || partyMeta;
  const { toasts, bumpedIds, dismissToast } = useDisplayUpvoteFeed(tracks);

  const joinUrl = useMemo(() => {
    const partyCode = (live && live.code) || code;
    if (!partyCode) return "";
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL || "";
    return `${origin}/p/${partyCode}`;
  }, [live, code]);

  const nowPlaying = live ? live.nowPlaying : null;
  const upNext = nextQueueTrack(tracks);
  const upcoming = useMemo(() => {
    const queue = tracks.filter((track) => !track.isPlaying);
    return queue.slice(0, 3);
  }, [tracks]);
  const isPaused = live ? live.isPaused : true;
  const playbackUpdatedAt = live ? live.playbackUpdatedAt : 0;
  const nowPlayingId = nowPlaying ? nowPlaying.id : undefined;
  const nowPlayingTrack = useMemo(
    () =>
      nowPlayingId
        ? tracks.find((track) => track.id === nowPlayingId) || null
        : null,
    [tracks, nowPlayingId],
  );
  const nowMs = usePlaybackNow({
    active: Boolean(nowPlayingId) && !isPaused,
  });
  const onlineCount = guests.filter((g) => isGuestOnline(g)).length;
  const nowPlayingVotes =
    nowPlayingTrack && nowPlayingTrack.upVoteCount != null
      ? nowPlayingTrack.upVoteCount
      : nowPlayingTrack && nowPlayingTrack.voteCount != null
        ? nowPlayingTrack.voteCount
        : 0;
  const nowPlayingBumped = nowPlayingId ? bumpedIds.has(nowPlayingId) : false;

  const activeParty = live && live.isActive ? live : null;

  const tvAudioLabels = useMemo(
    () => ({
      signInRequired: t.tv.audioSignIn,
      notController: t.tv.audioNotController,
      unsupportedBrowser: t.tv.audioUnsupported,
      connectFailed: t.tv.audioConnectFailed,
      premiumRequired: t.tv.audioPremium,
      authFailed: t.tv.audioAuthFailed,
    }),
    [t.tv],
  );

  const tvAudio = useTvDisplayAudio({
    party: activeParty,
    labels: tvAudioLabels,
  });

  useHostPlaybackSync({
    partyId: activeParty ? activeParty.id : "",
    party: activeParty,
    isController: tvAudio.audioActive && tvAudio.tvAudioLinked,
    nowPlayingId: nowPlayingId || null,
    sdkActiveDevice: tvAudio.sdkActiveDevice,
    sdkPaused: tvAudio.sdkPaused,
    positionMs: tvAudio.positionMs,
  });

  useLayoutEffect(() => {
    const previous = window.onSpotifyWebPlaybackSDKReady;
    window.onSpotifyWebPlaybackSDKReady = () => {
      try {
        if (previous) previous();
      } catch {
        // ignore
      }
      window.dispatchEvent(new Event("spotify-sdk-ready"));
    };
    if (window.Spotify) {
      window.dispatchEvent(new Event("spotify-sdk-ready"));
    }
  }, []);

  if (loadError) {
    return (
      <main className="tv-center-page">
        <p className="tv-error">{loadError}</p>
        <Link href="/tv" className="tv-link">
          {t.tv.backToEntry}
        </Link>
      </main>
    );
  }

  if (!live) {
    return (
      <main className="tv-center-page">
        <p className="tv-muted">{realtimeError || t.display.loading}</p>
      </main>
    );
  }

  if (!live.isActive) {
    return (
      <main className="tv-center-page">
        <p className="tv-ended-title">{t.brand}</p>
        <p className="tv-ended-sub">{t.display.ended}</p>
        <Link href={`/p/${live.code}`} className="tv-link">
          {t.display.viewRecap}
        </Link>
      </main>
    );
  }

  const displayPosition = resolvePlaybackPosition(live, {
    now: isPaused ? playbackUpdatedAt : nowMs,
  });
  const duration = Math.max(1, nowPlaying ? nowPlaying.durationMs || 1 : 1);
  const pct = nowPlaying
    ? Math.min(100, (displayPosition / duration) * 100)
    : 0;
  const isLive = Boolean(nowPlaying && !isPaused);

  const upNextVotes =
    upNext && upNext.upVoteCount != null
      ? upNext.upVoteCount
      : upNext && upNext.voteCount != null
        ? upNext.voteCount
        : 0;

  return (
    <>
      {tvAudio.sdkRequested ? (
        <Script
          src="https://sdk.scdn.co/spotify-player.js"
          strategy="afterInteractive"
          onReady={() => {
            if (window.Spotify) {
              window.dispatchEvent(new Event("spotify-sdk-ready"));
            }
          }}
        />
      ) : null}
      <TvAudioPrompt
        state={tvAudio.promptState}
        fallbackMessage={tvAudio.fallbackMessage}
        onEnableAudio={tvAudio.chooseTvAudio}
        onDisplayOnly={tvAudio.chooseDisplayOnly}
        onDismissFallback={tvAudio.dismissFallbackToDisplayOnly}
      />
      <main className="tv-main">
      {nowPlaying && nowPlaying.albumArtUrl ? (
        <>
          <div
            aria-hidden
            className="tv-bg-art"
            style={{ backgroundImage: `url(${nowPlaying.albumArtUrl})` }}
          />
          <div aria-hidden className="tv-bg-radial" />
          <div aria-hidden className="tv-bg-gradient-bottom" />
        </>
      ) : (
        <div aria-hidden className="tv-bg-ambient" />
      )}

      <div className="tv-content">
        <header className="tv-header">
          <div className="tv-header-main">
            <p className="tv-brand-title">{t.brand}</p>
            <div className="tv-meta-line">
              {live.hostDisplayName ? (
                <span>
                  {fill(t.display.hostedBy, { name: live.hostDisplayName })}
                </span>
              ) : null}
              {onlineCount > 0 ? (
                <>
                  <span className="tv-meta-dot" aria-hidden>
                    ·
                  </span>
                  <span className="tv-live-pill">
                    <span className="tv-live-dot-wrap">
                      <span className="tv-live-dot-ping" />
                      <span className="tv-live-dot" />
                    </span>
                    <span className="tv-live-count">
                      {fill(t.display.liveGuests, { count: onlineCount })}
                    </span>
                  </span>
                </>
              ) : null}
            </div>
          </div>
          <LocaleToggle className="tv-locale-btn" />
        </header>

        <div className="tv-columns">
          <section className="tv-stage">
            {nowPlaying ? (
              <div className="tv-now-row">
                <div className="tv-art-block">
                  {isLive ? <div aria-hidden className="tv-art-glow" /> : null}
                  <CoverArt
                    src={nowPlaying.albumArtUrl}
                    size={360}
                    priority
                    tvCompat
                    className="tv-cover-now"
                  />
                </div>

                <div className="tv-track-panel">
                  <div className="tv-now-label">
                    <PlayingEqualizer active={isLive} />
                    <span>
                      {t.display.nowPlayingLabel}
                      {isPaused ? ` · ${t.display.paused}` : ""}
                    </span>
                  </div>
                  <div className="tv-source-row">
                    <p className="tv-source-tag">
                      {nowPlaying.source === "fallback"
                        ? t.display.fallback
                        : t.display.request}
                    </p>
                    {nowPlayingVotes > 0 ? (
                      <VoteBadge
                        count={nowPlayingVotes}
                        bumped={nowPlayingBumped}
                        size="sm"
                      />
                    ) : null}
                  </div>
                  <h1 className="tv-track-title">{nowPlaying.name}</h1>
                  <p className="tv-track-artist">{nowPlaying.artists}</p>

                  <div className="tv-progress-wrap">
                    <div className="tv-progress-track">
                      <div
                        className="tv-progress-fill"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="tv-progress-times">
                      <span>{formatDuration(displayPosition)}</span>
                      <span>{formatDuration(duration)}</span>
                    </div>
                  </div>

                  {upNext && upcoming.length <= 1 ? (
                    <p className="tv-up-next-line">
                      <span className="tv-up-next-label">
                        {t.display.upNext}
                      </span>
                      <span className="tv-up-next-track">{upNext.name}</span>
                      <span> · {upNext.artists}</span>
                      <VoteBadge
                        count={upNextVotes}
                        bumped={upNext ? bumpedIds.has(upNext.id) : false}
                        size="sm"
                      />
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="tv-waiting-wrap">
                <p className="tv-waiting-kicker">{t.brand}</p>
                <h1 className="tv-waiting-title">{t.display.waitingTitle}</h1>
                <p className="tv-waiting-sub">{t.display.waitingSub}</p>
              </div>
            )}

            {upcoming.length > 1 ? (
              <div className="tv-upcoming-desktop">
                <UpcomingRow tracks={upcoming} bumpedIds={bumpedIds} />
              </div>
            ) : null}
          </section>

          <aside className="tv-aside">
            {joinUrl ? (
              <QrCard
                joinUrl={joinUrl}
                code={live.code}
                variant="display"
                hint={t.display.joinHint}
              />
            ) : null}

            {upcoming.length > 1 ? (
              <div className="tv-upcoming-mobile">
                <UpcomingRow tracks={upcoming} bumpedIds={bumpedIds} />
              </div>
            ) : null}
          </aside>
        </div>
      </div>

      <DisplayUpvoteToasts
        toasts={toasts}
        onDismiss={dismissToast}
        tvCompat
      />
    </main>
    </>
  );
}