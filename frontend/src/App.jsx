import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom'
import CreatorsPage from './pages/CreatorsPage'
import SettingsPage from './pages/SettingsPage'
import FeedPage from './pages/FeedPage'
import ViralPage from './pages/ViralPage'
import DashboardPage from './pages/DashboardPage'
import CreatorDetailPage from './pages/CreatorDetailPage'

function NavLink({ to, children }) {
  const location = useLocation()
  const isActive = location.pathname === to
  return (
    <Link
      to={to}
      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors ${
        isActive
          ? 'border-blue-500 text-gray-900'
          : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
      }`}
    >
      {children}
    </Link>
  )
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        {/* Navigation Bar */}
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex">
                <div className="flex-shrink-0 flex items-center mr-10">
                  <Link to="/" className="text-xl font-black text-blue-600 tracking-tighter flex items-center">
                    <div className="bg-blue-600 p-1.5 rounded-lg mr-2">
                      <div className="w-3 h-3 border-2 border-white rounded-sm"></div>
                    </div>
                    CRAWL MONITOR
                  </Link>
                </div>
                <div className="hidden sm:-my-px sm:flex sm:space-x-8">
                  <NavLink to="/">概览</NavLink>
                  <NavLink to="/feed">内容动态</NavLink>
                  <NavLink to="/viral">爆款发现</NavLink>
                  <NavLink to="/creators">达人管理</NavLink>
                  <NavLink to="/settings">设置</NavLink>
                </div>
              </div>
            </div>
          </div>
        </nav>

        {/* Page Content */}
        <main className="py-10">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/feed" element={<FeedPage />} />
            <Route path="/viral" element={<ViralPage />} />
            <Route path="/creators" element={<CreatorsPage />} />
            <Route path="/creator/:id" element={<CreatorDetailPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            {/* 404 Route */}
            <Route path="*" element={<div className="text-center py-20 bg-white mx-4 rounded-xl border border-gray-200 shadow-sm">404 - 页面未找到</div>} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App

