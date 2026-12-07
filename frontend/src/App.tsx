import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProtectedRoute from './components/ProtectedRoute';
import ProjectWorkspacePage from './pages/ProjectWorkspacePage';
import InviteAcceptPage from './pages/InviteAcceptPage';

// Send signed-in people to their projects and everyone else to sign in.
function Root() {
    const { isAuthenticated } = useAuth();
    return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />;
}

function App() {
    return (
        <AuthProvider>
            <Router>
                <Routes>
                    <Route path="/" element={<Root />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />

                    <Route element={<ProtectedRoute />}>
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/projects/:projectId" element={<ProjectWorkspacePage />} />
                        <Route path="/invite/:inviteCode" element={<InviteAcceptPage />} />
                    </Route>
                </Routes>
            </Router>
        </AuthProvider>
    );
}

export default App;
