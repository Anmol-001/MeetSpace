import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthForm, { type AuthFormValues } from '../components/AuthForm';
import { AuthLayout } from '../components/AuthLayout';
import apiClient from '../api/axios';
import { errorMessage } from '../api/errors';
import { useAuth } from '../contexts/AuthContext';

interface LoginLocationState {
    registered?: boolean;
    email?: string;
}

const LoginPage: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();
    const [error, setError] = useState<string | null>(null);
    const state = (location.state ?? {}) as LoginLocationState;

    const handleLogin = async ({ email, password }: AuthFormValues) => {
        try {
            const response = await apiClient.post('/auth/login', { email, password });
            const { user, token } = response.data;
            login(user, token);

            // Finish an invite that was opened before signing in.
            const pendingInvite = localStorage.getItem('pendingInviteCode');
            if (pendingInvite) {
                localStorage.removeItem('pendingInviteCode');
                navigate(`/invite/${pendingInvite}`);
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            setError(errorMessage(err, 'Sign in failed. Check your email and password and try again.'));
        }
    };

    return (
        <AuthLayout title="Sign in" subtitle="Welcome back to MeetSpace.">
            <AuthForm
                isLogin
                onSubmit={handleLogin}
                error={error}
                notice={state.registered ? 'Account created. Sign in to continue.' : null}
                initialEmail={state.email}
            />
        </AuthLayout>
    );
};

export default LoginPage;
