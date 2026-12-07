import React from 'react';
import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from './ui/Logo';
import { Avatar } from './ui/Avatar';
import { ThemeToggle } from './ui/ThemeToggle';

export const AppHeader: React.FC = () => {
    const { user, logout } = useAuth();
    return (
        <header className="border-b border-line bg-surface">
            <div className="mx-auto flex h-14 max-w-[56rem] items-center justify-between px-4 sm:px-6">
                <Link to="/dashboard" className="-mx-1 flex items-center rounded-md px-1 py-1" aria-label="MeetSpace projects">
                    <Logo />
                </Link>
                <div className="flex items-center gap-1.5">
                    <ThemeToggle />
                    {user && (
                        <span className="ml-1 hidden items-center gap-2 pr-1 text-[0.8125rem] font-medium text-ink-soft sm:flex">
                            <Avatar id={user.id} name={user.username} size="sm" />
                            {user.username}
                        </span>
                    )}
                    <button type="button" onClick={logout} className="btn btn-ghost btn-sm">
                        <LogOut />
                        Sign out
                    </button>
                </div>
            </div>
        </header>
    );
};
