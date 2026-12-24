"use client";

import type { SeasonId } from "@/content/seasons";
import { useI18n } from "@/i18n/client";

import styles from "./SeasonSwitch.module.css";

export type MapSeason = { id: SeasonId; name: string; date: string; year: string };
/** What the mountains wear: the drawn map, or the satellite's picture of a season. */
export type Surface = "drawn" | SeasonId;

/** Today's season, as the four pictures show it (snow lies in the valley into March). */
export function seasonNow(month = new Date().getMonth()): SeasonId {
  return month < 3 || month === 11 ? "winter" : month < 5 ? "spring" : month < 9 ? "summer" : "autumn";
}

/** One row over the map: the drawn map or the real ground in one of four seasons. */
export function SeasonSwitch({ seasons, value, onChange }: { seasons: MapSeason[]; value: Surface; onChange: (surface: Surface) => void }) {
  const { t } = useI18n();
  return (
    <div className={styles.place}>
      <div className={styles.switch} role="group" aria-label={t.explore.surface}>
        <button type="button" className={styles.option} aria-pressed={value === "drawn"} data-surface="drawn" onClick={() => onChange("drawn")}>
          <span className={styles.dot} aria-hidden="true" />
          {t.explore.drawn}
        </button>
        {seasons.map((s) => (
          <button key={s.id} type="button" className={styles.option} aria-pressed={value === s.id} data-surface={s.id} title={`${s.name} · ${s.date}`} onClick={() => onChange(s.id)}>
            <span className={styles.dot} aria-hidden="true" />
            {s.name}
            {value === s.id && <span className={styles.date}>{s.date}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
