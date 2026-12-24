import { WIDTHS } from "./photo-files";

/**
 * Image URLs per screen size (next/image custom loader — the static export
 * has no image server). The site's photos, views from the air and screenshots
 * exist in a few widths, up to the one their address names; other images,
 * such as the drawn ones, are used as they are.
 */
const PHOTO = /^(.*\/(?:photos|spots|screens)\/.+)-(\d+)\.webp$/;

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  const match = src.match(PHOTO);
  if (!match) return src;
  const max = Number(match[2]);
  return `${match[1]}-${Math.min(WIDTHS.find((w) => w >= width) ?? max, max)}.webp`;
}
