import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const useCanvasPreferences = create<{
  guideMargin: number;
  setGuideMargin: (value: number) => boolean;
}>()(
  persist(
    (set) => ({
      guideMargin: 24,
      setGuideMargin: (value) => {
        if (!Number.isFinite(value) || value < 0 || value > 144) return false;
        set({ guideMargin: value });
        return true;
      },
    }),
    {
      name: 'lsngrace.canvas-preferences',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ guideMargin: state.guideMargin }),
      merge: (stored, current) => {
        const value = (stored as { guideMargin?: unknown } | undefined)?.guideMargin;
        return {
          ...current,
          guideMargin:
            typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 144
              ? value
              : 24,
        };
      },
    },
  ),
);
