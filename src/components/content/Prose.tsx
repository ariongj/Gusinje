import type { ProseSection } from "@/content/pages";
import type { Locale } from "@/i18n/config";
import { loc } from "@/i18n/localize";
import type { Messages } from "@/i18n/messages/en";
import { cx } from "@/lib/cx";
import ui from "@/styles/ui.module.css";

import { SourceList } from "./SourceList";
import styles from "./Prose.module.css";

type Props = {
  sections: ProseSection[];
  lang: Locale;
  t: Messages;
  /** Start of the heading ids; pages with more than one block need a different one for each. */
  id?: string;
  /** Short sections side by side on wide screens. */
  columns?: boolean;
};

/** Long-form sections, each with its sources tucked into a disclosure. */
export function Prose({ sections, lang, t, id = "p", columns = false }: Props) {
  return (
    <div className={cx(styles.prose, columns && styles.columns)}>
      {sections.map((s, i) => (
        <section key={i} aria-labelledby={`${id}${i}`} className={styles.section}>
          <h2 id={`${id}${i}`} className={ui.h2}>
            {loc(s.heading, lang)}
          </h2>
          <div className={ui.prose}>
            {loc(s.body, lang).map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          {s.sources && s.sources.length > 0 && (
            <details className={styles.sources}>
              <summary>{t.common.sources}</summary>
              <SourceList ids={s.sources} lang={lang} t={t} />
            </details>
          )}
        </section>
      ))}
    </div>
  );
}
