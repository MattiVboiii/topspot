"use client";

import { CoverArt } from "@/components/party/CoverArt";
import {
  DISPLAY_UPVOTE_TOAST_MAX,
  type DisplayUpvoteToast,
} from "@/lib/hooks/use-display-upvote-feed";
import { fill, useT } from "@/lib/i18n/LocaleProvider";
import { useEffect, useState } from "react";

/** Visible hold before fade-down. */
const TOAST_HOLD_MS = 2800;
/** Must match `.tv-toast-out` duration. */
const TOAST_EXIT_MS = 420;

type Props = {
  toasts: DisplayUpvoteToast[];
  onDismiss: (toastId: string) => void;
  tvCompat?: boolean;
};

function UpvoteToastItem({
  toast,
  forceExit,
  onDismiss,
  tvCompat,
}: {
  toast: DisplayUpvoteToast;
  forceExit: boolean;
  onDismiss: (toastId: string) => void;
  tvCompat?: boolean;
}) {
  const t = useT();
  const [timedExit, setTimedExit] = useState(false);
  const exiting = forceExit || timedExit;

  useEffect(() => {
    if (forceExit) return;
    const holdTimer = window.setTimeout(
      () => setTimedExit(true),
      TOAST_HOLD_MS,
    );
    return () => window.clearTimeout(holdTimer);
  }, [forceExit]);

  useEffect(() => {
    if (!exiting) return;
    const removeTimer = window.setTimeout(
      () => onDismiss(toast.id),
      TOAST_EXIT_MS,
    );
    return () => window.clearTimeout(removeTimer);
  }, [exiting, onDismiss, toast.id]);

  if (tvCompat) {
    const toastClass = exiting ? "tv-toast tv-toast-out" : "tv-toast tv-toast-in";
    const arrowClass = exiting ? "tv-toast-arrow" : "tv-toast-arrow";
    return (
      <div className={toastClass}>
        <span aria-hidden className={arrowClass}>
          ▲
        </span>
        <CoverArt
          src={toast.albumArtUrl}
          size={48}
          tvCompat
          className="tv-cover-toast"
        />
        <div className="tv-toast-body">
          <p className="tv-toast-label">{t.display.upvoteToastLabel}</p>
          <p className="tv-toast-title">
            {fill(t.display.upvoteToast, { song: toast.trackName })}
          </p>
          <p className="tv-toast-artist">{toast.artists}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex max-w-lg items-center gap-3 rounded-2xl border border-emerald-300/25 bg-[#071018]/88 px-4 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-md ${
        exiting ? "display-upvote-toast-out" : "display-upvote-toast-in"
      }`}
    >
      <span
        aria-hidden
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-lg font-bold text-emerald-950 ${
          exiting ? "" : "display-upvote-toast-arrow"
        }`}
      >
        ▲
      </span>
      <CoverArt
        src={toast.albumArtUrl}
        size={48}
        className="h-12 w-12 shrink-0 rounded-lg object-cover"
      />
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-[0.22em] text-emerald-200/80">
          {t.display.upvoteToastLabel}
        </p>
        <p className="truncate text-base font-semibold text-white">
          {fill(t.display.upvoteToast, { song: toast.trackName })}
        </p>
        <p className="truncate text-sm text-white/50">{toast.artists}</p>
      </div>
    </div>
  );
}

export function DisplayUpvoteToasts({ toasts, onDismiss, tvCompat }: Props) {
  if (toasts.length === 0) return null;

  const overflowCount = Math.max(0, toasts.length - DISPLAY_UPVOTE_TOAST_MAX);
  const overflowIds = new Set(
    toasts.slice(0, overflowCount).map((toast) => toast.id),
  );

  if (tvCompat) {
    return (
      <div aria-live="polite" className="tv-toast-layer">
        {toasts.map((toast) => (
          <UpvoteToastItem
            key={toast.id}
            toast={toast}
            forceExit={overflowIds.has(toast.id)}
            onDismiss={onDismiss}
            tvCompat
          />
        ))}
      </div>
    );
  }

  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 bottom-6 z-30 flex flex-col items-center gap-3 px-4 sm:bottom-8"
    >
      {toasts.map((toast) => (
        <UpvoteToastItem
          key={toast.id}
          toast={toast}
          forceExit={overflowIds.has(toast.id)}
          onDismiss={onDismiss}
        />
      ))}
    </div>
  );
}