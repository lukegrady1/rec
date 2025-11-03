import { Routes, Route, Navigate } from 'react-router-dom'
import { HomePage } from './app/HomePage'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/auth/RegisterPage'
import { AdminLoginPage } from './features/auth/AdminLoginPage'
import { AdminDashboardPage } from './features/admin/AdminDashboardPage'
import { DashboardPage } from './app/DashboardPage'
import { ProgramDirectoryPage } from './features/programs/ProgramDirectoryPage'
import { ProgramDetailPage } from './features/programs/ProgramDetailPage'
import { RegistrationFlowPage } from './features/registrations/RegistrationFlowPage'
import { AdminProgramsPage } from './features/programs/AdminProgramsPage'
import { FamilyManagerPage } from './features/family/FamilyManagerPage'
import { PortalPage } from './pages/PortalPage'
import { AccountPage } from './pages/AccountPage'
import { EventsPage } from './pages/EventsPage'
import { EventsList } from './pages/admin/EventsList'
import { EventEditor } from './pages/admin/EventEditor'
import { Facilities } from './pages/Facilities'
import { FacilityDetail } from './pages/FacilityDetail'
import { FacilitiesList } from './pages/admin/FacilitiesList'
import { FacilityEditor } from './pages/admin/FacilityEditor'
import { ProtectedRoute } from './components/ProtectedRoute'
import { UserProtectedRoute } from './components/UserProtectedRoute'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />

      {/* Portal Routes (Authenticated Users) */}
      <Route
        path="/portal/*"
        element={
          <UserProtectedRoute>
            <PortalPage />
          </UserProtectedRoute>
        }
      />
      <Route
        path="/family"
        element={
          <UserProtectedRoute>
            <FamilyManagerPage />
          </UserProtectedRoute>
        }
      />
      <Route
        path="/account"
        element={
          <UserProtectedRoute>
            <AccountPage />
          </UserProtectedRoute>
        }
      />

      {/* Admin Routes */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/programs"
        element={
          <ProtectedRoute>
            <AdminProgramsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/family"
        element={
          <ProtectedRoute>
            <FamilyManagerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events"
        element={
          <ProtectedRoute>
            <EventsList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events/new"
        element={
          <ProtectedRoute>
            <EventEditor />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events/:id"
        element={
          <ProtectedRoute>
            <EventEditor />
          </ProtectedRoute>
        }
      />

      {/* Public Programs */}
      <Route path="/programs" element={<ProgramDirectoryPage />} />
      <Route path="/:orgSlug/programs" element={<ProgramDirectoryPage />} />
      <Route path="/:orgSlug/programs/:programId" element={<ProgramDetailPage />} />
      <Route path="/:orgSlug/programs/:programId/register" element={<RegistrationFlowPage />} />

      {/* Events */}
      <Route path="/events" element={<EventsPage />} />

      {/* Facilities / Rentals */}
      <Route path="/rentals" element={<Facilities />} />
      <Route path="/rentals/:id" element={<FacilityDetail />} />
      <Route path="/facilities" element={<Facilities />} />
      <Route path="/registrations" element={<div>Registrations Page (Coming Soon)</div>} />
      <Route path="/admin/registrations" element={<ProtectedRoute><div>Admin Registrations (Coming Soon)</div></ProtectedRoute>} />

      {/* Admin Facilities */}
      <Route
        path="/admin/facilities"
        element={
          <ProtectedRoute>
            <FacilitiesList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/facilities/new"
        element={
          <ProtectedRoute>
            <FacilityEditor />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/facilities/:id"
        element={
          <ProtectedRoute>
            <FacilityEditor />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App
