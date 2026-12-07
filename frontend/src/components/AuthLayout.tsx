import React from 'react';
import { FileCode } from 'lucide-react';
import { Logo } from './ui/Logo';
import { AvatarStack } from './ui/Avatar';
import { ThemeToggle } from './ui/ThemeToggle';
import { presenceColor } from './ui/presence';

const PEOPLE = [
    { id: 'preview-priya-6', name: 'priya' },
    { id: 'preview-rahul-4', name: 'rahul' },
    { id: 'preview-you-3', name: 'you' },
];

const Cursor: React.FC<{ name: string; id: string }> = ({ name, id }) => {
    const color = presenceColor(id);
    return (
        <span className="relative inline-block h-[1.2em] w-[2px] align-[-0.2em]" style={{ backgroundColor: color }}>
            <span
                className="absolute bottom-full left-0 mb-0.5 whitespace-nowrap rounded-[4px] rounded-bl-none px-1.5 py-px font-sans text-[0.65rem] font-semibold leading-4 text-white"
                style={{ backgroundColor: color }}
            >
                {name}
            </span>
        </span>
    );
};

const Kw: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="text-accent">{children}</span>;
const Str: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="text-live">{children}</span>;

/** A still of what MeetSpace is for: two people editing the same file. */
const CollabPreview: React.FC = () => (
    <div className="w-full max-w-[30rem]" aria-hidden>
        <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-pop">
            <div className="flex h-11 items-center justify-between border-b border-line px-4">
                <span className="flex items-center gap-2 text-[0.8125rem] font-medium text-ink">
                    <FileCode className="h-4 w-4 text-muted" />
                    room.js
                </span>
                <AvatarStack people={PEOPLE} />
            </div>
            <pre className="overflow-hidden px-4 pb-5 pt-7 font-mono text-[0.78rem] leading-[1.9] text-ink-soft">
                <code>
                    <span className="mr-4 select-none text-muted/60">1</span><Kw>export function</Kw> <span className="text-ink">joinRoom</span>(room, user) {'{'}{'\n'}
                    <span className="mr-4 select-none text-muted/60">2</span>  room.members.add(user.id);{'\n'}
                    <span className="mr-4 select-none text-muted/60">3</span>  room.broadcast(<Str>'presence_update'</Str>);<Cursor name="priya" id="preview-priya-6" />{'\n'}
                    <span className="mr-4 select-none text-muted/60">4</span>{'}'}{'\n'}
                    <span className="mr-4 select-none text-muted/60">5</span>{'\n'}
                    <span className="mr-4 select-none text-muted/60">6</span><span className="text-muted">// <span className="ms-typing">handle reconnects here</span></span><Cursor name="rahul" id="preview-rahul-4" />
                </code>
            </pre>
        </div>
        <h2 className="mt-9 text-[1.375rem] font-semibold leading-snug tracking-[-0.015em] text-ink">
            Code, sketch and talk in one shared space.
        </h2>
        <p className="mt-2 max-w-[27rem] text-[0.9375rem] leading-relaxed text-muted">
            Edit files together, map ideas out on a whiteboard and join a voice call without leaving the project.
        </p>
    </div>
);

interface AuthLayoutProps {
    title: string;
    subtitle?: React.ReactNode;
    children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ title, subtitle, children }) => (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col px-6 py-6 sm:px-10">
            <div className="flex items-center justify-between">
                <Logo />
                <ThemeToggle />
            </div>
            <main className="flex flex-1 items-center py-12">
                <div className="mx-auto w-full max-w-[22rem]">
                    <h1 className="text-[1.75rem] font-semibold leading-tight tracking-[-0.02em]">{title}</h1>
                    {subtitle && <p className="mt-2 text-[0.9375rem] text-muted">{subtitle}</p>}
                    <div className="mt-8">{children}</div>
                </div>
            </main>
        </div>
        <aside className="hidden items-center justify-center border-l border-line bg-canvas px-12 lg:flex">
            <CollabPreview />
        </aside>
    </div>
);
