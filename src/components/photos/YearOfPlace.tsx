import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/localize";
import type { Messages } from "@/i18n/messages/en";
import { spotViews } from "@/lib/season-view";
import detail from "@/styles/detail.module.css";
import ui from "@/styles/ui.module.css";

import { Seasons } from "./Seasons";

/** One place from the same side on four days of the year; nothing where there are no pictures of it. */
export function YearOfPlace({ slug, name, mapHref, lang, t }: { slug: string; name: string; mapHref: string; lang: Locale; t: Messages }) {
  const views = spotViews(slug, lang);
  if (!views.length) return null;
  return (
    <section className={detail.block} aria-labelledby="year">
      <h2 id="year" className={ui.h2}>
        {fill(t.seasons.ofPlace, { name })}
      </h2>
      <Seasons seasons={views} of={name} mapHref={mapHref} />
      <p className={`${ui.small} ${ui.muted}`}>{t.seasons.noteSpot}</p>
    </section>
  );
}
