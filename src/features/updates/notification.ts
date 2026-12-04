export type UpdateState = {
  phase: string;
  version?: string;
  percent?: number;
  message?: string;
};

export const DISMISSED_UPDATE_KEY = 'lsngrace.dismissed-update';

export function updateNoticeKey(state: UpdateState): string | undefined {
  if (['available', 'ready'].includes(state.phase) && state.version)
    return state.version;
  return undefined;
}

export function showUpdateDetails(
  state: UpdateState,
  dismissed: string | null,
  opened: boolean,
): boolean {
  if (opened) return true;
  const key = updateNoticeKey(state);
  return key !== undefined && key !== dismissed;
}
