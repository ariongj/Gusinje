"use client";

import { useI18n } from "@/i18n/client";
import ui from "@/styles/ui.module.css";

import type { ExploreItem } from "./types";

/** Said wherever a listing is named: invented for the demo, or taken from open data and not checked. */
export function OriginMark({ item }: { item: ExploreItem }) {
  const { t } = useI18n();
  if (item.demo) return <span className={ui.badgeGold}>{t.common.demo}</span>;
  if (item.openData) return <span className={ui.badgeWarn}>{t.common.openData}</span>;
  return null;
}
