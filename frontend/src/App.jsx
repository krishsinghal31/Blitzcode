import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoadingScreen from './components/LoadingScreen';

// Import Pages
import LandingPage from './pages/LandingPage';
import ProblemLibrary from './pages/ProblemLibrary';
import ProblemDetail from './pages/ProblemDetail';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Signup from './pages/Signup';
import CreateProblem from './pages/CreateProblem';
import AdminPanel from './pages/AdminPanel';

// Protected Route Guard Component
const ProtectedRoute = ({ children, requireAdmin, requireSuperadmin }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <LoadingScreen
        message="Loading User Session"
        subtitle="Verifying authentication token..."
      />
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireSuperadmin && user?.role !== 'superadmin') {
    return <Navigate to="/problems" replace />;
  }

  if (requireAdmin && user?.role !== 'admin' && user?.role !== 'superadmin') {
    return <Navigate to="/problems" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/problems" element={<ProblemLibrary />} />

          {/* Authenticated Protected Routes */}
          <Route 
            path="/problem/:id" 
            element={
              <ProtectedRoute>
                <ProblemDetail />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/create-problem" 
            element={
              <ProtectedRoute requireAdmin={true}>
                <CreateProblem />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/panel" 
            element={
              <ProtectedRoute requireAdmin={true}>
                <AdminPanel />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/superadmin/dashboard" 
            element={<Navigate to="/admin/panel" replace />}
          />

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;

