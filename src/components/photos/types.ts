import type { FilmTopic } from "@/content/films";
import type { Credit } from "@/content/types";

/** One photo on the wall: built on the server by src/lib/photo-wall.ts. */
export type WallPhoto = {
  src: string;
  alt: string;
  width: number;
  height: number;
  position?: string;
  credit: Credit;
  topic: FilmTopic;
  /** Where it was taken. */
  place?: { name: string; href: string; mapHref?: string };
};
