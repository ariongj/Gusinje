import { Photo } from "@/components/ui/Photo";

import styles from "./FilmCover.module.css";
import type { FilmView } from "./types";

type Props = { film: FilmView; sizes: string; eager?: boolean; className?: string };

/** A film's cover: this guide's photo of the place or, where it has none, a plain sheet with contour lines. */
export function FilmCover({ film: { cover }, sizes, eager, className }: Props) {
  if (!cover) return <span className={styles.plain} />;
  return <Photo key={cover.src} src={cover.src} alt="" sizes={sizes} eager={eager} position={cover.position} className={className} />;
}
