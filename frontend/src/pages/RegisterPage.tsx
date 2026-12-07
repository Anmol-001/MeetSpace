import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthForm, { type AuthFormValues } from '../components/AuthForm';
import { AuthLayout } from '../components/AuthLayout';
import apiClient from '../api/axios';
import { errorMessage } from '../api/errors';

const RegisterPage: React.FC = () => {
    const navigate = useNavigate();
    const [error, setError] = useState<string | null>(null);

    const handleRegister = async ({ username, email, password }: AuthFormValues) => {
        try {
            await apiClient.post('/auth/register', { username, email, password });
            navigate('/login', { state: { registered: true, email } });
        } catch (err) {
            setError(errorMessage(err, 'Could not create your account. Try a different email or username.'));
        }
    };

    return (
        <AuthLayout title="Create your account" subtitle="Start a project and invite your team.">
            <AuthForm isLogin={false} onSubmit={handleRegister} error={error} />
        </AuthLayout>
    );
};

export default RegisterPage;
