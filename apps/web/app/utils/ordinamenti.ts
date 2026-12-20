import type { OrdineElenco } from "@calories-diary/shared";

/**
 * The orders of the food and favorite meal lists, the same in the screens and in the pickers;
 * "Più usati" is the default everywhere. kcal are per 100 g/ml for a food, the whole meal for a
 * favorite meal.
 */
export const ordinamentiElenco: { label: string; value: OrdineElenco }[] = [
  { label: "Più usati", value: "uso" },
  { label: "Kcal crescenti", value: "kcal" },
  { label: "Kcal decrescenti", value: "kcalDesc" },
];
