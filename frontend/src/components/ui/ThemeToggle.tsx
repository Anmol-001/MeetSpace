import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../contexts/theme';

export const ThemeToggle: React.FC = () => {
    const { theme, toggleTheme } = useTheme();
    const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    return (
        <button type="button" onClick={toggleTheme} className="btn btn-ghost btn-icon btn-sm" title={label} aria-label={label}>
            {theme === 'dark' ? <Sun /> : <Moon />}
        </button>
    );
};
