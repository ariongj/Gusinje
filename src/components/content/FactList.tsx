import type { ReactNode } from "react";

import styles from "./FactList.module.css";

export type Fact = { label: string; value?: ReactNode; note?: ReactNode };

/**
 * Label/value pairs. What isn't known is named in one last row that says "not
 * yet verified", rather than left out, guessed or repeated line by line.
 */
export function FactList({ facts, missing }: { facts: Fact[]; missing: string }) {
  const known = facts.filter((f) => f.value !== undefined);
  const unknown = facts.filter((f) => f.value === undefined);
  return (
    <dl className={styles.list}>
      {known.map((fact) => (
        <div key={fact.label} className={styles.row}>
          <dt className={styles.label}>{fact.label}</dt>
          <dd className={styles.value}>
            {fact.value}
            {fact.note && <span className={styles.note}>{fact.note}</span>}
          </dd>
        </div>
      ))}
      {unknown.length > 0 && (
        <div className={styles.missing} data-testid="facts-missing">
          <dt className={styles.label}>{missing}</dt>
          <dd className={styles.names}>
            {unknown.map((fact) => (
              <span key={fact.label}>{fact.label}</span>
            ))}
          </dd>
        </div>
      )}
    </dl>
  );
}
