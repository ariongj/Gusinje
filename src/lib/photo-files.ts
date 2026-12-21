/**
 * The files behind a photo in the catalogue: public/photos/<name>-<width>.webp,
 * made by scripts/photos.mjs. The script, the catalogue and the image loader
 * all read the widths from here.
 */

export const WIDTHS = [330, 640, 960, 1280, 1920, 3840];

/** The widest copy: 1920 px, or 3840 for a panorama (cards show only a slice of its width). Never more than the original has. */
export function largestWidth(width: number, height: number): number {
  const limit = width / height > 3 ? 3840 : 1920;
  return WIDTHS.findLast((w) => w <= Math.min(width, limit)) ?? WIDTHS[0];
}

/** gusinjeValley → gusinje-valley */
export const fileName = (key: string) => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
