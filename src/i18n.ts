import catalog from './locales/catalog.json';
import overrides from './locales/overrides.json';
export type InterfaceLanguage = 'es' | 'gl' | 'en';
let language: InterfaceLanguage = 'es';
export function setInterfaceLanguage(value: InterfaceLanguage = 'es') { language = value; }
export function interfaceLanguage() { return language; }
export function t(source: string, values: unknown[] = []): string {
  const entry = (overrides as Record<string, {en:string;gl:string}>)[source.trim()] ?? (catalog as Record<string, { en: string; gl: string }>)[source];
  const translated = language === 'es' ? source : entry?.[language];
  const text = translated === undefined ? source : `${source.match(/^\s*/)?.[0]??''}${translated.trim()}${source.match(/\s*$/)?.[0]??''}`;
  return text.replace(/\{(\d+)\}/g, (match, index) => Number(index) < values.length ? String(values[Number(index)]) : match);
}
