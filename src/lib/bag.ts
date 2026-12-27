import { create } from "zustand";
import { persist } from "zustand/middleware";

export type BagLine = {
  id: string;
  size: string;
  qty: number;
};

type BagState = {
  lines: BagLine[];
  add: (id: string, size: string) => void;
  setQty: (id: string, size: string, qty: number) => void;
  remove: (id: string, size: string) => void;
  clear: () => void;
};

export const useBag = create<BagState>()(
  persist(
    (set, get) => ({
      lines: [],
      add: (id, size) => {
        const lines = get().lines;
        const index = lines.findIndex((line) => line.id === id && line.size === size);
        if (index >= 0) {
          const next = lines.slice();
          next[index] = { ...next[index], qty: next[index].qty + 1 };
          set({ lines: next });
          return;
        }
        set({ lines: [...lines, { id, size, qty: 1 }] });
      },
      setQty: (id, size, qty) => {
        set({
          lines: get()
            .lines.map((line) =>
              line.id === id && line.size === size ? { ...line, qty } : line,
            )
            .filter((line) => line.qty > 0),
        });
      },
      remove: (id, size) => {
        set({
          lines: get().lines.filter((line) => !(line.id === id && line.size === size)),
        });
      },
      clear: () => set({ lines: [] }),
    }),
    {
      name: "elvare-bag",
      partialize: (state) => ({ lines: state.lines }),
      skipHydration: true,
    },
  ),
);
