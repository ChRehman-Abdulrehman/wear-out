import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { buildStudioEntries } from '../lib/studio';

export const useStudioStore = create(
  persist(
    (set) => ({
      open: false,
      outfit: {},
      autoRotate: true,
      openStudio: () => set({ open: true }),
      closeStudio: () => set({ open: false }),
      toggleStudio: () => set((state) => ({ open: !state.open })),
      toggleAutoRotate: () => set((state) => ({ autoRotate: !state.autoRotate })),
      addProduct: (product, categories, options = {}) => {
        const { entries, config } = buildStudioEntries(product, categories, options);
        if (!entries.length) {
          return { ok: false, message: 'Virtual try-on is not available for this item yet.' };
        }
        set((state) => {
          const outfit = { ...state.outfit };
          for (const entry of entries) outfit[entry.slot] = entry;
          return { outfit, open: true };
        });
        return { ok: true, entries, config };
      },
      removeSlot: (slot) => set((state) => {
        const outfit = { ...state.outfit };
        delete outfit[slot];
        return { outfit };
      }),
      clearOutfit: () => set({ outfit: {} }),
    }),
    {
      name: 'wearout-studio-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ outfit: state.outfit, autoRotate: state.autoRotate }),
    }
  )
);
