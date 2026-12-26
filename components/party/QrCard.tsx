"use client";

import { fill, useT } from "@/lib/i18n/LocaleProvider";
import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

type Props = {
  joinUrl: string;
  code: string;
  variant?: "default" | "compact" | "display";
  hint?: string;
};

export function QrCard({ joinUrl, code, variant = "default", hint }: Props) {
  const t = useT();
  const display = variant === "display";
  const compact = variant === "compact";
  const qrSize = display ? 420 : compact ? 200 : 280;
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(joinUrl, {
      width: qrSize,
      margin: 2,
      color: { dark: "#0b1220", light: "#ffffff" },
    }).then((url) => {
      if (!cancelled) setDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [joinUrl, qrSize]);

  if (display) {
    return (
      <div className="tv-qr-card">
        <div>
          <p className="tv-qr-kicker">{t.qr.scanToJoin}</p>
          {hint ? <p className="tv-qr-hint">{hint}</p> : null}
        </div>
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={dataUrl}
            alt={fill(t.qr.altParty, { code })}
            width={qrSize}
            height={qrSize}
            className="tv-qr-image"
          />
        ) : (
          <div className="tv-qr-skeleton" aria-hidden />
        )}
        <div>
          <p className="tv-qr-code-label">{t.qr.orEnterCode}</p>
          <p className="tv-qr-code-value">{code}</p>
        </div>
      </div>
    );
  }

  const qrClass = compact
    ? "h-40 w-40"
    : "h-56 w-56";

  return (
    <div
      className={`flex flex-col items-center text-center ${
        compact
          ? "gap-2.5 rounded-2xl bg-white/10 p-4 backdrop-blur"
          : "gap-4 rounded-2xl bg-white/10 p-6 backdrop-blur"
      }`}
    >
      <div>
        <p
          className={`uppercase tracking-[0.22em] text-emerald-200/85 ${
            compact ? "text-xs sm:text-sm" : "text-xs sm:text-sm"
          }`}
        >
          {t.qr.scanToJoin}
        </p>
      </div>
      {dataUrl ? (
        <Image
          src={dataUrl}
          alt={fill(t.qr.altParty, { code })}
          width={qrSize}
          height={qrSize}
          unoptimized
          className={`${qrClass} rounded-2xl bg-white p-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.35)]`}
        />
      ) : (
        <div className={`${qrClass} animate-pulse rounded-2xl bg-white/20`} />
      )}
      <div>
        <p className="text-sm text-white/55">{t.qr.orEnterCode}</p>
        <p
          className={`mt-1 font-mono font-bold tracking-[0.35em] text-white ${
            compact ? "text-2xl sm:text-3xl" : "text-4xl"
          }`}
        >
          {code}
        </p>
      </div>
      {!compact && (
        <a
          href={joinUrl}
          className="break-all text-xs text-emerald-200/90 underline-offset-2 hover:underline"
        >
          {joinUrl}
        </a>
      )}
    </div>
  );
}