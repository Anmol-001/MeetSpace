import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { CircleAlert, CircleCheck } from 'lucide-react';
import apiClient from '../api/axios';
import { errorMessage } from '../api/errors';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from '../components/ui/Logo';

type Status = 'joining' | 'joined' | 'failed';

const InviteAcceptPage: React.FC = () => {
    const { inviteCode } = useParams<{ inviteCode: string }>();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const [status, setStatus] = useState<Status>('joining');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isAuthenticated) {
            // Remember the invite and finish it after signing in.
            localStorage.setItem('pendingInviteCode', inviteCode || '');
            navigate('/login');
            return;
        }

        let redirect: number | undefined;
        apiClient
            .post('/invites/accept', { inviteCode })
            .then(response => {
                setStatus('joined');
                redirect = window.setTimeout(() => navigate(`/projects/${response.data.projectId}`), 1200);
            })
            .catch(err => {
                setStatus('failed');
                setError(errorMessage(err, 'This invite link is invalid or has expired. Ask the project owner for a new one.'));
            });
        return () => window.clearTimeout(redirect);
    }, [isAuthenticated, inviteCode, navigate]);

    return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-6">
            <div className="w-full max-w-[24rem] rounded-xl border border-line bg-surface p-7 text-center">
                <Logo className="justify-center" />
                <div className="mt-7 flex justify-center">
                    {status === 'joining' && <span className="spinner h-5 w-5 text-muted" aria-hidden />}
                    {status === 'joined' && <CircleCheck className="h-6 w-6 text-live" aria-hidden />}
                    {status === 'failed' && <CircleAlert className="h-6 w-6 text-danger" aria-hidden />}
                </div>
                <h1 className="mt-3 text-[1.0625rem] font-semibold" role="status">
                    {status === 'joining' && 'Joining the project…'}
                    {status === 'joined' && "You're in. Opening the project…"}
                    {status === 'failed' && "Couldn't join the project"}
                </h1>
                {error && <p className="mt-1.5 text-[0.875rem] text-muted">{error}</p>}
                {status === 'failed' && (
                    <Link to="/dashboard" className="btn btn-secondary mt-6">
                        Go to your projects
                    </Link>
                )}
            </div>
        </div>
    );
};

export default InviteAcceptPage;
