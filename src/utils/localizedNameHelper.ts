import { EmployeeProfile, Language } from '../types/delegate';

export function parseLocalizedNames(raw?: string | null): Record<string, string> {
  if (!raw || typeof raw !== 'string') return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
  } catch {
    // ignore malformed json
  }
  return {};
}

/**
 * Returns the employee's display name for the active language.
 * For Arabic ('ar'), returns `employee.name`.
 * For non-Arabic ('en', 'ur', 'bn'), returns ONLY the saved localized name in that language
 * (or '' if not yet entered by the user).
 */
export function getDisplayNameForLang(
  employee: Pick<EmployeeProfile, 'name' | 'localized_names'> | null | undefined,
  lang: Language = 'ar'
): string {
  if (!employee) return '';
  if (lang === 'ar') return (employee.name || '').trim();
  const map = parseLocalizedNames(employee.localized_names);
  return (map[lang] || '').trim();
}

export function getAddNamePromptForLang(lang: Language): string {
  switch (lang) {
    case 'en':
      return 'Write your name in English';
    case 'ur':
      return 'اپنا نام اردو میں لکھیں';
    case 'bn':
      return 'বাংলায় আপনার নাম লিখুন';
    default:
      return '';
  }
}
