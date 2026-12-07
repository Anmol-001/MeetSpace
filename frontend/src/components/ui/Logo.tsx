import React from 'react';
import clsx from 'clsx';

/** Two people (blue and vermilion) and the space they share (ink). */
export const LogoMark: React.FC<{ className?: string }> = ({ className }) => {
    const clipId = React.useId();
    return (
        <svg viewBox="0 0 30 20" className={clsx('h-5 w-[1.875rem]', className)} aria-hidden>
            <defs>
                <clipPath id={clipId}>
                    <circle cx="10" cy="10" r="8.5" />
                </clipPath>
            </defs>
            <circle cx="10" cy="10" r="8.5" fill="#2563eb" />
            <circle cx="20" cy="10" r="8.5" fill="#c4432b" />
            <circle cx="20" cy="10" r="8.5" fill="currentColor" clipPath={`url(#${clipId})`} />
        </svg>
    );
};

export const Logo: React.FC<{ className?: string }> = ({ className }) => (
    <span className={clsx('inline-flex items-center gap-2 text-ink', className)}>
        <LogoMark />
        <span className="text-[0.9375rem] font-semibold tracking-[-0.01em]">MeetSpace</span>
    </span>
);
