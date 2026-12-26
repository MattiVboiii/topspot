"use client";

import Image from "next/image";

type Props = {
  src: string | null | undefined;
  alt?: string;
  size: number;
  className?: string;
  priority?: boolean;
  /** Use a plain img tag for Chromium 69 TV displays. */
  tvCompat?: boolean;
};

/** Album/playlist art from Spotify CDN (or empty placeholder). */
export function CoverArt({
  src,
  alt = "",
  size,
  className,
  priority = false,
  tvCompat = false,
}: Props) {
  if (!src) {
    const placeholderClass = className
      ? `${className} tv-cover-placeholder`
      : "tv-cover-placeholder";
    return (
      <div
        className={placeholderClass}
        style={{ width: size, height: size }}
      />
    );
  }
  if (tvCompat) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        className={className}
        loading={priority ? "eager" : "lazy"}
      />
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={className}
      priority={priority}
      unoptimized={src.startsWith("data:")}
    />
  );
}
