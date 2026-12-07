import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleAlert, CircleCheck, Eye, EyeOff } from 'lucide-react';

export interface AuthFormValues {
    email: string;
    password: string;
    username: string;
}

interface AuthFormProps {
    isLogin: boolean;
    onSubmit: (values: AuthFormValues) => Promise<void>;
    error: string | null;
    notice?: string | null;
    initialEmail?: string;
}

const AuthForm: React.FC<AuthFormProps> = ({ isLogin, onSubmit, error, notice, initialEmail = '' }) => {
    const [email, setEmail] = useState(initialEmail);
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await onSubmit({ email, password, username });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate={false}>
            {notice && !error && (
                <p className="flex items-start gap-2 rounded-lg bg-live-soft px-3 py-2.5 text-[0.8125rem] text-ink">
                    <CircleCheck className="mt-px h-4 w-4 shrink-0 text-live" aria-hidden />
                    {notice}
                </p>
            )}
            {error && (
                <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-[0.8125rem] text-ink">
                    <CircleAlert className="mt-px h-4 w-4 shrink-0 text-danger" aria-hidden />
                    {error}
                </p>
            )}

            {!isLogin && (
                <div>
                    <label htmlFor="username" className="field-label">Username</label>
                    <input
                        id="username"
                        type="text"
                        className="field-input"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        autoComplete="username"
                        required
                    />
                </div>
            )}
            <div>
                <label htmlFor="email" className="field-label">Email</label>
                <input
                    id="email"
                    type="email"
                    className="field-input"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="you@example.com"
                    aria-invalid={!!error || undefined}
                    required
                />
            </div>
            <div>
                <label htmlFor="password" className="field-label">Password</label>
                <div className="relative">
                    <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        className="field-input pr-10"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        autoComplete={isLogin ? 'current-password' : 'new-password'}
                        aria-invalid={!!error || undefined}
                        required
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword(v => !v)}
                        className="btn btn-ghost btn-icon btn-sm absolute right-1 top-1 h-8 w-8 text-muted"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        title={showPassword ? 'Hide password' : 'Show password'}
                    >
                        {showPassword ? <EyeOff /> : <Eye />}
                    </button>
                </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg mt-2 w-full" disabled={isSubmitting}>
                {isSubmitting && <span className="spinner" aria-hidden />}
                {isLogin ? (isSubmitting ? 'Signing in…' : 'Sign in') : isSubmitting ? 'Creating account…' : 'Create account'}
            </button>

            <p className="pt-3 text-center text-[0.8125rem] text-muted">
                {isLogin ? 'New to MeetSpace? ' : 'Already have an account? '}
                <Link
                    to={isLogin ? '/register' : '/login'}
                    className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                >
                    {isLogin ? 'Create an account' : 'Sign in'}
                </Link>
            </p>
        </form>
    );
};

export default AuthForm;
