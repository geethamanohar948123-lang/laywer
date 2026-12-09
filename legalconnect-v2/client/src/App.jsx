import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CaseProvider } from './context/CaseContext';
import Navbar from './components/common/Navbar';
import RoleSwitcherBanner from './components/common/RoleSwitcherBanner';
import LoginPage from './pages/LoginPage';
import ClientPortal from './pages/ClientPortal';
import LawyerPortal from './pages/LawyerPortal';
import PolicePortal from './pages/PolicePortal';

function RoleGuard({ allowedRole, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== allowedRole) {
    if (user.role === 'Client') return <Navigate to="/client" replace />;
    if (user.role === 'Lawyer') return <Navigate to="/lawyer" replace />;
    if (user.role === 'Police_IO') return <Navigate to="/police" replace />;
    return <Navigate to="/login" replace />;
  }
  return children;
}

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'Client') return <Navigate to="/client" replace />;
  if (user.role === 'Lawyer') return <Navigate to="/lawyer" replace />;
  if (user.role === 'Police_IO') return <Navigate to="/police" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <CaseProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col bg-slate-50">
            <Navbar />
            <RoleSwitcherBanner />
            <main className="flex-1">
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/client"
                  element={
                    <RoleGuard allowedRole="Client">
                      <ClientPortal />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/lawyer"
                  element={
                    <RoleGuard allowedRole="Lawyer">
                      <LawyerPortal />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/police"
                  element={
                    <RoleGuard allowedRole="Police_IO">
                      <PolicePortal />
                    </RoleGuard>
                  }
                />
                <Route path="*" element={<HomeRedirect />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </CaseProvider>
    </AuthProvider>
  );
}
