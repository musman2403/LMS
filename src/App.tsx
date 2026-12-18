import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Footer } from './components/Footer.tsx'
import { Navbar } from './components/Navbar.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import { AboutPage } from './pages/AboutPage.tsx'
import { ContactPage } from './pages/ContactPage.tsx'
import { ProtectedRoute } from './components/ProtectedRoute.tsx'
import { RoleDashboardRedirect } from './components/RoleDashboardRedirect.tsx'
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx'
import { TeacherDashboardPage } from './pages/TeacherDashboardPage.tsx'
import { StudentDashboardPage } from './pages/StudentDashboardPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { PricingPage } from './pages/PricingPage.tsx'
import { ServicesPage } from './pages/ServicesPage.tsx'
import { SignupPage } from './pages/SignupPage.tsx'
import './styles/home.css'
import './styles/dashboard.css'

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

function AppShell() {
  const { pathname } = useLocation()
  const isWorkspaceRoute = pathname.startsWith('/dashboard')

  return (
    <>
      <ScrollToTop />
      {!isWorkspaceRoute && <Navbar />}
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/dashboard" element={<RoleDashboardRedirect />} />
          <Route element={<ProtectedRoute allowedRoles={['super_admin', 'institution_admin']} />}>
            <Route path="/dashboard/admin" element={<AdminDashboardPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['teacher']} />}>
            <Route path="/dashboard/teacher" element={<TeacherDashboardPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route path="/dashboard/student" element={<StudentDashboardPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isWorkspaceRoute && <Footer />}
    </>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  )
}

export default App
