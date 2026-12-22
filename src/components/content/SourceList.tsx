import { getSource } from "@/content/sources";
import type { Source } from "@/content/types";
import { formatDate, type Locale } from "@/i18n/config";
import { fill, loc } from "@/i18n/localize";
import type { Messages } from "@/i18n/messages/en";

import styles from "./SourceList.module.css";

/** A source's title as published; our own content's in the visitor's language. */
export const sourceTitle = (source: Source, lang: Locale) => (typeof source.title === "string" ? source.title : loc(source.title, lang));

/** Sources with publisher, kind and the date consulted. */
export function SourceList({ ids, lang, t }: { ids: readonly string[]; lang: Locale; t: Messages }) {
  const unique = [...new Set(ids)];
  if (!unique.length) return null;
  return (
    <ul className={styles.list}>
      {unique.map((id) => {
        const s = getSource(id);
        const title = sourceTitle(s, lang);
        return (
          <li key={id} className={styles.item}>
            <span className={styles.kind} data-kind={s.kind}>
              {t.verification.sourceKind[s.kind]}
            </span>{" "}
            {s.url ? (
              <a href={s.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
                {title}
              </a>
            ) : (
              title
            )}{" "}
            <span className={styles.meta}>
              — {s.publisher}, {fill(t.verification.consulted, { date: formatDate(s.accessed, lang) })}
              {s.note && "."}
            </span>
            {s.note && <span className={styles.note}> {loc(s.note, lang)}</span>}
          </li>
        );
      })}
    </ul>
  );
}
