"use client";

import { LocaleToggle } from "@/components/LocaleToggle";
import {
  displayPathForCode,
  isCompletePartyCode,
  normalizeTvPartyCodeInput,
} from "@/lib/tv/display-code";
import { useT } from "@/lib/i18n/LocaleProvider";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

export default function TvEntryPage() {
  const t = useT();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function openDisplay(partyCode: string) {
    const normalized = normalizeTvPartyCodeInput(partyCode);
    if (!isCompletePartyCode(normalized)) {
      setError(t.tv.invalidCode);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/parties/by-code/${normalized}`);
      const data = (await res.json()) as { party?: { code: string }; error?: string };
      if (!res.ok || !data.party) {
        setError(data.error || t.tv.partyNotFound);
        return;
      }
      router.push(displayPathForCode(data.party.code));
    } catch {
      setError(t.tv.partyNotFound);
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void openDisplay(code);
  }

  return (
    <main className="tv-entry tv-bg-ambient" style={{ position: "relative" }}>
      <div className="tv-entry-top">
        <LocaleToggle className="tv-locale-btn" />
      </div>
      <p className="tv-entry-brand">{t.brand}</p>
      <h1 className="tv-entry-title">{t.tv.title}</h1>
      <p className="tv-entry-sub">{t.tv.subtitle}</p>

      <form className="tv-entry-form" onSubmit={onSubmit}>
        <input
          className="tv-entry-input"
          value={code}
          onChange={(e) => {
            setCode(normalizeTvPartyCodeInput(e.target.value));
            setError(null);
          }}
          placeholder={t.tv.codePlaceholder}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={6}
          inputMode="text"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "tv-code-error" : undefined}
        />
        <button
          type="submit"
          className="tv-entry-btn"
          disabled={busy || !isCompletePartyCode(code)}
        >
          {busy ? t.tv.opening : t.tv.openDisplay}
        </button>
        {error ? (
          <p id="tv-code-error" className="tv-entry-error" role="alert">
            {error}
          </p>
        ) : null}
      </form>

      <p className="tv-entry-hint">{t.tv.bookmarkHint}</p>
    </main>
  );
}