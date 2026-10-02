import { create } from "zustand"

// Shared open state, so the header's Search button and ⌘K open the same palette.
export const usePalette = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
