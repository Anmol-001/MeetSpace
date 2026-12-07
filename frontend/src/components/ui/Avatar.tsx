import React from 'react';
import clsx from 'clsx';
import { initials, presenceColor } from './presence';

interface AvatarProps {
    id: string;
    name: string;
    size?: 'sm' | 'md';
    className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ id, name, size = 'md', className }) => (
    <span
        title={name}
        aria-label={name}
        style={{ backgroundColor: presenceColor(id) }}
        className={clsx(
            'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white',
            size === 'sm' ? 'h-6 w-6 text-[0.625rem]' : 'h-8 w-8 text-[0.6875rem]',
            className,
        )}
    >
        {initials(name)}
    </span>
);

interface AvatarStackProps {
    people: { id: string; name: string }[];
    max?: number;
}

/** Overlapping avatars for everyone currently in the project. */
export const AvatarStack: React.FC<AvatarStackProps> = ({ people, max = 4 }) => {
    const shown = people.slice(0, max);
    const hidden = people.length - shown.length;
    return (
        <div className="flex items-center" aria-label={`${people.length} online`}>
            {shown.map((person, i) => (
                <Avatar
                    key={person.id}
                    id={person.id}
                    name={person.name}
                    className={clsx('ring-2 ring-surface', i > 0 && '-ml-1')}
                />
            ))}
            {hidden > 0 && (
                <span
                    title={people.slice(max).map(p => p.name).join(', ')}
                    className="-ml-1 inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-subtle px-1.5 text-[0.6875rem] font-semibold text-ink-soft ring-2 ring-surface"
                >
                    +{hidden}
                </span>
            )}
        </div>
    );
};
