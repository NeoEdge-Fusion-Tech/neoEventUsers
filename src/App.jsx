import React, { Suspense, lazy } from 'react';
import {
  BrowserRouter,
  Link,
  Routes,
  Route,
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './components/ui';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

const Home = lazy(() => import('./pages/Home'));
const LoginPage = lazy(() => import('./pages/Login'));
const RegisterType = lazy(() => import('./pages/RegisterType'));
const Signup = lazy(() => import('./pages/SignUp'));
const VendorDashboard = lazy(() => import('./pages/VendorDashboard'));
const OwnerDashboard = lazy(() => import('./pages/OwnerDashboard'));
const VendorMarketplace = lazy(() => import('./pages/VendorMarketplace'));
const PublicVendorProfile = lazy(() => import('./pages/PublicVendorProfile'));
const ProfileSettings = lazy(() => import('./pages/ProfileSettings'));
const MyTickets = lazy(() => import('./pages/MyTickets'));
const Registration = lazy(() => import('./pages/Registration'));
const OrganizerEventDetails = lazy(() => import('./pages/OrganizerEventDetails'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const EventConsole = lazy(() => import('./pages/EventConsole'));
const PhotoGallery = lazy(() => import('./pages/PhotoGallery'));
const LivePhotoWall = lazy(() => import('./pages/LivePhotoWall'));
const PaymentVerify = lazy(() => import('./pages/PaymentVerify'));
const EventUpload = lazy(() => import('./pages/EventUpload'));
const NeoAdminDashboard = lazy(() => import('./pages/NeoAdminDashboard'));

const RouteFallback = () => (
  <div style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--on-surface-variant)' }}>
    Loading...
  </div>
);

const NotFoundPage = () => (
  <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
    <h2>Page Not Found</h2>
    <p style={{ color: 'var(--on-surface-variant)', margin: '1rem 0' }}>
      The page you are looking for does not exist or has moved.
    </p>
    <Link to="/" style={{ color: 'var(--primary)', fontWeight: 700 }}>
      Return Home
    </Link>
  </div>
);

const UnauthorizedPage = () => (
  <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
    <h2>Access Denied</h2>
    <p style={{ color: 'var(--on-surface-variant)', margin: '1rem 0' }}>
      Your current account role does not have permission to view this page.
    </p>
    <Link to="/" style={{ color: 'var(--primary)', fontWeight: 700 }}>
      Return Home
    </Link>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <div className="app-container">
            <Navbar />
            <main>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<RegisterType />} />
                  <Route path="/signup/:type" element={<Signup />} />
                  <Route path="/verify-email" element={<VerifyEmail />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />

                  <Route
                    path="/vendor/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['VENDOR']}>
                        <VendorDashboard />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="/vendors" element={<VendorMarketplace />} />
                  <Route path="/vendor/profile/:idOrSlug" element={<PublicVendorProfile />} />
                  <Route path="/p/:idOrSlug" element={<PublicVendorProfile />} />

                  {/* Attendee & Personal Tickets / Memories Routes (accessible to any authenticated role) */}
                  <Route
                    path="/tickets"
                    element={
                      <ProtectedRoute>
                        <MyTickets />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/event-console/:regId"
                    element={
                      <ProtectedRoute>
                        <EventConsole />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/gallery"
                    element={
                      <ProtectedRoute>
                        <PhotoGallery />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/events/:eventId/gallery"
                    element={
                      <ProtectedRoute>
                        <PhotoGallery />
                      </ProtectedRoute>
                    }
                  />

                  {/* Public / Token-Gated Live Event Photo Wall & Venue QR Kiosk */}
                  <Route path="/events/:eventId/live-wall" element={<LivePhotoWall />} />

                  {/* Public Registration Purchase Route */}
                  <Route path="/register/:eventId" element={<Registration />} />
                  <Route path="/payment/verify" element={<PaymentVerify />} />

                  {/* Settings Route */}
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <ProfileSettings />
                      </ProtectedRoute>
                    }
                  />

                  {/* Owner Routes */}
                  <Route
                    path="/owner/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['OWNER']}>
                        <OwnerDashboard />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/organizer/event/:eventId"
                    element={
                      <ProtectedRoute allowedRoles={['OWNER']}>
                        <OrganizerEventDetails />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/upload/:eventId"
                    element={
                      <ProtectedRoute allowedRoles={['VENDOR', 'OWNER']}>
                        <EventUpload />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/neo-admin"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <NeoAdminDashboard />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="/unauthorized" element={<UnauthorizedPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </main>
            </div>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;

