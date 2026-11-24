import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute, GuestRoute } from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import DashboardPage from './pages/DashboardPage';
import ContactListPage from './pages/ContactListPage';
import ContactDetailPage from './pages/ContactDetailPage';
import FollowUpsPage from './pages/FollowUpsPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import NotFoundPage from './pages/NotFoundPage';
import ContactFormModal from './components/ContactFormModal';
import ErrorBoundary from './components/ErrorBoundary';
import Toast from './components/Toast';
import contactService from './api/contactService';

function AppContent() {
  const { isAuthenticated } = useAuth();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const handleCreateContact = async (formData) => {
    try {
      setIsSubmitting(true);
      await contactService.create(formData);
      setToast({ message: 'Contact saved to your CRM!', type: 'success' });
      setIsAddModalOpen(false);
      // Dispatch event to notify Dashboard / ContactListPage to refresh
      window.dispatchEvent(new CustomEvent('contact-updated'));
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.errors?.join(', ') ||
        'Failed to save contact';
      setToast({ message: errorMsg, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-blue-100 selection:text-blue-900">
      {/* Global Sticky Navbar */}
      <Navbar onOpenAddModal={() => setIsAddModalOpen(true)} />

      {/* Main Content Router */}
      <main className="flex-1">
        <ErrorBoundary>
          <Routes>
            {/* Main Page: Dashboard when authenticated, Product Landing when guest */}
            <Route
              path="/"
              element={
                isAuthenticated ? (
                  <DashboardPage onOpenAddModal={() => setIsAddModalOpen(true)} />
                ) : (
                  <ContactListPage
                    isAddModalTriggered={isAddModalOpen}
                    onCloseAddTrigger={() => setIsAddModalOpen(false)}
                  />
                )
              }
            />

            {/* Contacts Directory */}
            <Route
              path="/contacts"
              element={
                <ProtectedRoute>
                  <ContactListPage
                    isAddModalTriggered={isAddModalOpen}
                    onCloseAddTrigger={() => setIsAddModalOpen(false)}
                  />
                </ProtectedRoute>
              }
            />

            {/* Follow-up Reminders */}
            <Route
              path="/follow-ups"
              element={
                <ProtectedRoute>
                  <FollowUpsPage />
                </ProtectedRoute>
              }
            />

            {/* Contact Details View */}
            <Route
              path="/contacts/:id"
              element={
                <ProtectedRoute>
                  <ContactDetailPage />
                </ProtectedRoute>
              }
            />

            {/* Guest Authentication Routes */}
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <LoginPage />
                </GuestRoute>
              }
            />
            <Route
              path="/signup"
              element={
                <GuestRoute>
                  <SignupPage />
                </GuestRoute>
              }
            />

            {/* 404 Route */}
            <Route path="/404" element={<NotFoundPage />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
        </ErrorBoundary>
      </main>

      {/* Global Add Contact Modal (accessible from Navbar or Dashboard) */}
      <ContactFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmitContact={handleCreateContact}
        isSubmitting={isSubmitting}
      />

      {/* Global Feedback Toast */}
      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200/80 py-8 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4">
          <p className="font-semibold text-slate-600">ContactFlow</p>
          <p className="mt-1">
            Simple, focused contact management & CRM for personal and professional relationships.
          </p>
        </div>
      </footer>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
