// Gadgets/Aecg_Localization.ts
// Registry (singleton map) of resource bundles. Each resource file registers itself;
// a page reads all labels of its module with SalGetLocalLabels("Aecr_<Module>").

export type LanguageCode = "en" | "vi" | "ja";
export type LabelTable = Record<string, string>;
export type ResourceBundle = Record<LanguageCode, LabelTable>;

const STR_LANGUAGE_STORAGE_KEY = "aec_language";
const STR_DEFAULT_LANGUAGE: LanguageCode = "en";
const arrSupportedLanguages: LanguageCode[] = ["en", "vi", "ja"];
const hshResourceRegistry: Record<string, ResourceBundle> = {};

export function SalRegisterLocalLabels(
  strModule: string,
  objBundle: ResourceBundle,
): void {
  hshResourceRegistry[strModule] = objBundle;
}

export function SalGetCurrentLanguage(): LanguageCode {
  const strStored = localStorage.getItem(STR_LANGUAGE_STORAGE_KEY);
  return arrSupportedLanguages.includes(strStored as LanguageCode)
    ? (strStored as LanguageCode)
    : STR_DEFAULT_LANGUAGE;
}

// The labels are read once per page, so the page is loaded again in the new language.
export function SalSetCurrentLanguage(strLanguage: LanguageCode): void {
  localStorage.setItem(STR_LANGUAGE_STORAGE_KEY, strLanguage);
  window.location.reload();
}

// Labels of the current language; a key missing there falls back to English.
export function SalGetLocalLabels(strModule: string): LabelTable {
  const objBundle = hshResourceRegistry[strModule];
  if (!objBundle) return {};
  return {
    ...objBundle[STR_DEFAULT_LANGUAGE],
    ...objBundle[SalGetCurrentLanguage()],
  };
}

// Replaces {0}, {1}... with the given values.
export function SalFormatLabel(
  strTemplate: string,
  ...arrArgs: Array<string | number>
): string {
  return strTemplate.replace(/\{(\d+)\}/g, (strMatch, strIndex) => {
    const intIndex = Number(strIndex);
    return intIndex < arrArgs.length ? String(arrArgs[intIndex]) : strMatch;
  });
}

// Dynamic text that does not need a resource key.
export function SalRawLabelPlaceholder(strContent: string): string {
  return strContent;
}
