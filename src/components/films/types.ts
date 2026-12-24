import type { FilmTopic } from "@/content/films";

/** One film, ready to show: built on the server by src/lib/film-data.ts. */
export type FilmView = {
  id: string;
  title: string;
  titleLang: string;
  channel: string;
  channelUrl: string;
  topic: FilmTopic;
  /** One of this guide's own photos of the place (not a picture from the film), if there is one. */
  cover?: { src: string; alt: string; position?: string };
  places: { name: string; href: string }[];
};
