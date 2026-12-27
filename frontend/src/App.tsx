import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingSpinner } from './components/LoadingSpinner';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import { MainLayout } from './layouts/MainLayout';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const EventsPage = lazy(() =>
  import('./pages/EventsPage').then((m) => ({ default: m.EventsPage }))
);
const EventDetailPage = lazy(() =>
  import('./pages/EventDetailPage').then((m) => ({ default: m.EventDetailPage }))
);
const PublicOrganizerProfilePage = lazy(() =>
  import('./pages/PublicOrganizerProfilePage').then((m) => ({
    default: m.PublicOrganizerProfilePage,
  }))
);
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const AttendeeDashboardPage = lazy(() =>
  import('./pages/AttendeeDashboardPage').then((m) => ({ default: m.AttendeeDashboardPage }))
);
const SavedEventsPage = lazy(() =>
  import('./pages/SavedEventsPage').then((m) => ({ default: m.SavedEventsPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const OrganizerDashboardPage = lazy(() =>
  import('./pages/OrganizerDashboardPage').then((m) => ({ default: m.OrganizerDashboardPage }))
);
const MyEventsPage = lazy(() =>
  import('./pages/MyEventsPage').then((m) => ({ default: m.MyEventsPage }))
);
const CreateEventPage = lazy(() =>
  import('./pages/CreateEventPage').then((m) => ({ default: m.CreateEventPage }))
);
const EditEventPage = lazy(() =>
  import('./pages/EditEventPage').then((m) => ({ default: m.EditEventPage }))
);
const EventAttendeesPage = lazy(() =>
  import('./pages/EventAttendeesPage').then((m) => ({ default: m.EventAttendeesPage }))
);
const AccessDeniedPage = lazy(() =>
  import('./pages/AccessDeniedPage').then((m) => ({ default: m.AccessDeniedPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <Suspense fallback={<LoadingSpinner label="Loading page..." />}>
              <Routes>
                <Route element={<MainLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/events" element={<EventsPage />} />
                  <Route path="/events/:id" element={<EventDetailPage />} />
                  <Route path="/organizers/:id" element={<PublicOrganizerProfilePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/register" element={<RegisterPage />} />

                  <Route element={<ProtectedRoute />}>
                    <Route path="/bookings" element={<AttendeeDashboardPage />} />
                    <Route path="/saved" element={<SavedEventsPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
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

                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
