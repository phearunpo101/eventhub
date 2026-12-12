import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import { MainLayout } from './layouts/MainLayout';
import { AccessDeniedPage } from './pages/AccessDeniedPage';
import { AttendeeDashboardPage } from './pages/AttendeeDashboardPage';
import { CreateEventPage } from './pages/CreateEventPage';
import { EditEventPage } from './pages/EditEventPage';
import { EventAttendeesPage } from './pages/EventAttendeesPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { EventsPage } from './pages/EventsPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MyEventsPage } from './pages/MyEventsPage';
import { OrganizerDashboardPage } from './pages/OrganizerDashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/events/:id" element={<EventDetailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/bookings" element={<AttendeeDashboardPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/access-denied" element={<AccessDeniedPage />} />
              </Route>

              <Route element={<ProtectedRoute requireOrganizer />}>
                <Route path="/organizer/dashboard" element={<OrganizerDashboardPage />} />
                <Route path="/organizer/events" element={<MyEventsPage />} />
                <Route path="/organizer/events/new" element={<CreateEventPage />} />
                <Route path="/organizer/events/:id/edit" element={<EditEventPage />} />
                <Route path="/organizer/events/:id/attendees" element={<EventAttendeesPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
