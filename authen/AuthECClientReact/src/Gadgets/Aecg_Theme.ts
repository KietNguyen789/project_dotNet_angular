export type ThemeName = "light" | "dark";
const STR_THEME_STORAGE_KEY = "aec_theme";

export function SalGetCurrentTheme(): ThemeName {
  const strStored = localStorage.getItem(STR_THEME_STORAGE_KEY);
  if (strStored === "light" || strStored === "dark") return strStored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function SalApplyTheme(strTheme: ThemeName): void {
  document.documentElement.dataset.theme = strTheme;
}

export function SalSetCurrentTheme(strTheme: ThemeName): void {
  localStorage.setItem(STR_THEME_STORAGE_KEY, strTheme);
  SalApplyTheme(strTheme);
}
