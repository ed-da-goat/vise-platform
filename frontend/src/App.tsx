import { Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './stores/themeStore'
import { PageTransition } from './components/ui/PageTransition'
import { Sidebar } from './components/layout/Sidebar'
import { TopBar } from './components/layout/TopBar'
import Dashboard from './pages/Dashboard'

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-main">
        <TopBar />
        <main className="app-content">
          {children}
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AppLayout>
        <Routes>
          <Route path="/" element={<PageTransition><Dashboard /></PageTransition>} />
        </Routes>
      </AppLayout>
    </ThemeProvider>
  )
}
