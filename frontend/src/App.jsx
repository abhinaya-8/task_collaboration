import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import Login from '@/pages/Login';
import Signup from '@/pages/Signup';
import Dashboard from '@/pages/Dashboard';
import ProjectBoard from '@/pages/ProjectBoard';
import Profile from '@/pages/Profile';
import OwnerDashboard from '@/pages/OwnerDashboard';
import AdminDashboard from '@/pages/AdminDashboard';
import MemberDashboard from '@/pages/MemberDashboard';
import { useApp } from '@/context/AppContext';
import '@/App.css';

const ROLE_HOME = {
  owner: '/owner',
  admin: '/admin',
  member: '/member',
};

const getRoleHomePath = (role) => ROLE_HOME[role] || '/projects';

const ProtectedRoute = ({ children }) => {
  const { token } = useApp();
  return token ? children : <Navigate to="/login" replace />;
};

const RoleRoute = ({ role, children }) => {
  const { token, selectedRole } = useApp();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (!role) {
    return children;
  }

  if (selectedRole !== role) {
    const fallback = getRoleHomePath(selectedRole);
    return <Navigate to={fallback} replace />;
  }

  return children;
};

function App() {
  const { token, isHydrating, selectedRole } = useApp();

  // Wait until hydration finishes
  if (isHydrating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-pink-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={token ? <Navigate to={getRoleHomePath(selectedRole)} replace /> : <Login />} />
          <Route path="/signup" element={token ? <Navigate to={getRoleHomePath(selectedRole)} replace /> : <Signup />} />
          <Route path="/" element={<Navigate to={token ? getRoleHomePath(selectedRole) : '/login'} replace />} />
          <Route
            path="/owner"
            element={
              <RoleRoute role="owner">
                <OwnerDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <RoleRoute role="admin">
                <AdminDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/member"
            element={
              <RoleRoute role="member">
                <MemberDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/projects"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:id"
            element={
              <ProtectedRoute>
                <ProjectBoard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </div>
  );
}

export default App;
