import { ShiftActionsDeps, useShiftMediaHandlers } from '../shift/useShiftMediaHandlers';
import { useShiftSubmitActions } from '../shift/useShiftSubmitActions';

export function useAppShiftMediaAndActions(deps: ShiftActionsDeps) {
  const media = useShiftMediaHandlers(deps);
  const submit = useShiftSubmitActions(deps);
  return { ...media, ...submit };
}
