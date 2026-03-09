import { Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './stores/themeStore'
import { PageTransition } from './components/ui/PageTransition'
import { Sidebar } from './components/layout/Sidebar'
import { TopBar } from './components/layout/TopBar'
import Dashboard from './pages/Dashboard'
import ClientsPage from './pages/ClientsPage'
import ClientDetailPage from './pages/ClientDetailPage'
import SettingsPage from './pages/SettingsPage'
import ChartDemo from './pages/ChartDemo'
import PortfoliosPage from './pages/PortfoliosPage'
import PortfolioDetailPage from './pages/PortfolioDetailPage'
import PortfolioBuilderPage from './pages/PortfolioBuilderPage'
import ModelPortfoliosPage from './pages/ModelPortfoliosPage'
import ManagePage from './pages/ManagePage'
import RebalancePreviewPage from './pages/RebalancePreviewPage'
import XRayPage from './pages/XRayPage'
import ComparisonsPage from './pages/ComparisonsPage'
import ReportsPage from './pages/ReportsPage'
import OnboardingPage from './pages/OnboardingPage'
import QuestionnairePage from './pages/QuestionnairePage'
import WorkflowsPage from './pages/WorkflowsPage'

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
          <Route path="/clients" element={<PageTransition><ClientsPage /></PageTransition>} />
          <Route path="/clients/:id" element={<PageTransition><ClientDetailPage /></PageTransition>} />
          <Route path="/portfolios" element={<PageTransition><PortfoliosPage /></PageTransition>} />
          <Route path="/portfolios/new" element={<PageTransition><PortfolioBuilderPage /></PageTransition>} />
          <Route path="/portfolios/:id" element={<PageTransition><PortfolioDetailPage /></PageTransition>} />
          <Route path="/models" element={<PageTransition><ModelPortfoliosPage /></PageTransition>} />
          <Route path="/portfolios/:id/xray" element={<PageTransition><XRayPage /></PageTransition>} />
          <Route path="/manage" element={<PageTransition><ManagePage /></PageTransition>} />
          <Route path="/manage/rebalance/:id" element={<PageTransition><RebalancePreviewPage /></PageTransition>} />
          <Route path="/comparisons" element={<PageTransition><ComparisonsPage /></PageTransition>} />
          <Route path="/comparisons/new" element={<PageTransition><ComparisonsPage /></PageTransition>} />
          <Route path="/reports" element={<PageTransition><ReportsPage /></PageTransition>} />
          <Route path="/onboarding/:clientId" element={<PageTransition><OnboardingPage /></PageTransition>} />
          <Route path="/onboarding/:clientId/questionnaire" element={<PageTransition><QuestionnairePage /></PageTransition>} />
          <Route path="/workflows" element={<PageTransition><WorkflowsPage /></PageTransition>} />
          <Route path="/settings" element={<PageTransition><SettingsPage /></PageTransition>} />
          <Route path="/charts" element={<PageTransition><ChartDemo /></PageTransition>} />
        </Routes>
      </AppLayout>
    </ThemeProvider>
  )
}
