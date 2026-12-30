import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Resolve a localized value from a record that may contain
 * both new-style keys ("ru", "en") and legacy ones ("ru-RU", "en-EN").
 */
export function getLocalizedValue(record: Record<string, string>, i18nLanguage: string): string {
  if (!record) return "";

  const hasDash = i18nLanguage.includes("-");
  const baseLang = hasDash ? i18nLanguage.split("-")[0] : i18nLanguage;

  if (record[baseLang]) {
    return record[baseLang];
  }

  if (record[i18nLanguage]) {
    return record[i18nLanguage];
  }

  const regionCandidates: Record<string, string[]> = {
    en: ["en-EN", "en-US", "en-GB"],
    ru: ["ru-RU"],
  };
  const candidates: string[] = regionCandidates[baseLang] || [];
  for (const key of candidates) {
    if (record[key]) return record[key];
  }

  const startsWith = Object.keys(record).find((k) =>
    k.toLowerCase().startsWith(baseLang.toLowerCase()),
  );
  if (startsWith) return record[startsWith];

  if (record["en"]) return record["en"];
  if (record["en-EN"]) return record["en-EN"];

  const values = Object.values(record);
  return values.length ? values[0] : "";
}
