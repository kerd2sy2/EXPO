import { DelegateWithStatus } from '../../services/supervisorApi';
import { extractKeySortValue } from '../employees/Employees';
import { matchesArabicSearch } from '../../../../utils/arabicSearch';

export type FieldFilter = 'all' | 'today' | 'working' | 'finished';

export function calcLiveElapsed(startIso?: string): string {
  if (!startIso) return '';
  try {
    const diffMs = Date.now() - new Date(startIso).getTime();
    if (diffMs <= 0) return 'بدأ للتو';
    const mins = Math.floor(diffMs / 60000);
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    if (hrs === 0) return `منذ ${remMins} د`;
    return `منذ ${hrs} س و ${remMins} د`;
  } catch {
    return '';
  }
}

export function filterAndSortFieldDelegates(
  delegates: DelegateWithStatus[],
  filter: FieldFilter,
  searchQuery: string,
  isDelegateActuallyWorking: (d: DelegateWithStatus) => boolean
): DelegateWithStatus[] {
  const hasQuery = searchQuery.trim().length > 0;

  return delegates
    .filter((d) => {
      const isWorking = isDelegateActuallyWorking(d);
      const finishedToday = Boolean(d.finished_today);
      if (filter === 'working' && !isWorking) return false;
      if (filter === 'finished' && (isWorking || !finishedToday)) return false;
      if (filter === 'today' && !hasQuery && !isWorking && !finishedToday) return false;
      if (!hasQuery) return true;

      return matchesArabicSearch(
        searchQuery,
        d.name,
        d.key_number,
        d.active_motorcycle || d.motorcycle_number,
        d.application_id
      );
    })
    .sort((a, b) => {
      const keyA = extractKeySortValue(a.key_number);
      const keyB = extractKeySortValue(b.key_number);
      if (keyA !== keyB) return keyA - keyB;
      return (a.name || '').localeCompare(b.name || '', 'ar');
    });
}
