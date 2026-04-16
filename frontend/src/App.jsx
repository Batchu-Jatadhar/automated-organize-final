import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import GoalPage from './pages/GoalPage.jsx';
import ArtifactPage from './pages/ArtifactPage.jsx';
import PublicRegisterPage from './pages/PublicRegisterPage.jsx';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen bg-night flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="text-muted font-display text-sm">Initializing...</p>
      </div>
    </div>
  );
  return user ? children : <Navigate to="/login" />;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/goal/:id" element={<ProtectedRoute><GoalPage /></ProtectedRoute>} />
          <Route path="/goal/:goalId/artifact/:taskId" element={<ProtectedRoute><ArtifactPage /></ProtectedRoute>} />
          <Route path="/register/:goalId" element={<PublicRegisterPage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
