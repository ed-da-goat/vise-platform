import { create } from 'zustand'
import type { User, DashboardStats } from '../types'

interface AppState {
  currentUser: User | null
  sidebarCollapsed: boolean
  dashboardStats: DashboardStats | null
  setCurrentUser: (user: User | null) => void
  toggleSidebar: () => void
  setDashboardStats: (stats: DashboardStats) => void
}

export const useAppStore = create<AppState>((set) => ({
  currentUser: null,
  sidebarCollapsed: false,
  dashboardStats: null,
  setCurrentUser: (user) => set({ currentUser: user }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setDashboardStats: (stats) => set({ dashboardStats: stats }),
}))
