"use client";

import { useT } from "@/lib/i18n/LocaleProvider";
import type { TvAudioPromptState } from "@/lib/hooks/use-tv-display-audio";

type Props = {
  state: TvAudioPromptState;
  fallbackMessage: string | null;
  onEnableAudio: () => void;
  onDisplayOnly: () => void;
  onDismissFallback: () => void;
};

export function TvAudioPrompt({
  state,
  fallbackMessage,
  onEnableAudio,
  onDisplayOnly,
  onDismissFallback,
}: Props) {
  const t = useT();

  if (state === "hidden") return null;

  const activating = state === "activating";
  const showFallback = state === "fallback" && Boolean(fallbackMessage);

  return (
    <div className="tv-audio-overlay" role="dialog" aria-modal="true">
      <div className="tv-audio-dialog">
        <h2 className="tv-audio-title">{t.tv.audioTitle}</h2>
        <p className="tv-audio-body">{t.tv.audioBody}</p>

        {showFallback ? (
          <p className="tv-audio-fallback" role="alert">
            {fallbackMessage}
          </p>
        ) : null}

        <div className="tv-audio-actions">
          {showFallback ? (
            <button
              type="button"
              className="tv-audio-btn tv-audio-btn--primary"
              onClick={onDismissFallback}
            >
              {t.tv.audioDisplayOnly}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="tv-audio-btn tv-audio-btn--primary"
                onClick={onEnableAudio}
                disabled={activating}
              >
                {activating ? t.tv.audioConnecting : t.tv.audioEnable}
              </button>
              <button
                type="button"
                className="tv-audio-btn tv-audio-btn--secondary"
                onClick={onDisplayOnly}
                disabled={activating}
              >
                {t.tv.audioDisplayOnly}
              </button>
            </>
          )}
        </div>

        {!showFallback ? (
          <p className="tv-audio-footnote">{t.tv.audioFootnote}</p>
        ) : null}
      </div>
    </div>
  );
}