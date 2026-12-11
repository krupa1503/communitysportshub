import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SportHubAIChat } from './components/SportHubAIChat';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { ExploreFacilitiesPage } from './pages/ExploreFacilitiesPage';
import { FacilityDetailsPage } from './pages/FacilityDetailsPage';
import { BookingCheckoutPage } from './pages/BookingCheckoutPage';
import { BookingConfirmationPage } from './pages/BookingConfirmationPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { StaffDashboardPage } from './pages/StaffDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <LanguageProvider>
          <CurrencyProvider>
            <ToastProvider>
              <AuthProvider>
                <div className="min-h-screen flex flex-col bg-white text-neutral-900">
                  <Navbar />
                  <div className="flex-1">
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/login" element={<AuthPage defaultMode="login" />} />
                      <Route path="/register" element={<AuthPage defaultMode="register" />} />
                      <Route path="/facilities" element={<ExploreFacilitiesPage />} />
                      <Route path="/facilities/:facilityId" element={<FacilityDetailsPage />} />
                      <Route
                        path="/booking/checkout"
                        element={
                          <ProtectedRoute>
                            <BookingCheckoutPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/booking/confirmation/:bookingId"
                        element={
                          <ProtectedRoute>
                            <BookingConfirmationPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/dashboard"
                        element={
                          <ProtectedRoute allowedRoles={['user', 'staff', 'admin']}>
                            <UserDashboardPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/staff"
                        element={
                          <ProtectedRoute allowedRoles={['staff', 'admin']}>
                            <StaffDashboardPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin"
                        element={
                          <ProtectedRoute allowedRoles={['admin']}>
                            <AdminDashboardPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </div>
                  <Footer />
                  <SportHubAIChat mode="floating" />
                </div>
              </AuthProvider>
            </ToastProvider>
          </CurrencyProvider>
        </LanguageProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
