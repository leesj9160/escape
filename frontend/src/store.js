import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useStore = create(
  persist(
    (set) => ({
      settings: {
        engine: 'gtts',
        voice: null,
        speed: 1.0,
      },
      setSettings: (newSettings) => set((state) => ({ settings: { ...state.settings, ...newSettings } })),
      bookProgress: {},
      setBookProgress: (bookId, index) => set((state) => ({
        bookProgress: { ...state.bookProgress, [bookId]: index }
      })),
      user: null,
      login: (userData) => set({ user: userData }),
      logout: () => set({ user: null }),
      setPremium: (status) => set((state) => ({ user: { ...state.user, is_premium: status } })),
    }),
    {
      name: 'audiobook-storage',
    }
  )
);

export default useStore;
