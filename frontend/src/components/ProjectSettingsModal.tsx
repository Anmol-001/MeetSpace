import React, { useState, useEffect } from 'react';
import { ChevronDown, Trash2 } from 'lucide-react';
import apiClient from '../api/axios';
import { errorMessage } from '../api/errors';
import { type User } from '../contexts/AuthContext';
import { useToast } from '../contexts/toast';
import { Dialog } from './ui/Dialog';
import { Avatar } from './ui/Avatar';

interface Project {
    id: string;
    name: string;
}

interface Member {
    userId: string;
    username: string;
    email: string;
    role: 'owner' | 'editor' | 'viewer';
}

interface ProjectSettingsModalProps {
    isOpen: boolean;
    onRequestClose: () => void;
    project: Project | null;
    currentUser: User | null;
    onProjectDeleted: (projectId: string) => void;
    onProjectRenamed?: (projectId: string, name: string) => void;
}

const Section: React.FC<{ title: string; hint?: React.ReactNode; children: React.ReactNode }> = ({ title, hint, children }) => (
    <section className="border-t border-line py-5 first:border-t-0 first:pt-0 last:pb-0">
        <h3 className="text-[0.875rem] font-semibold">{title}</h3>
        {hint && <p className="mt-0.5 text-[0.8125rem] text-muted">{hint}</p>}
        <div className="mt-3">{children}</div>
    </section>
);

export const ProjectSettingsModal: React.FC<ProjectSettingsModalProps> = ({
    isOpen,
    onRequestClose,
    project,
    currentUser,
    onProjectDeleted,
    onProjectRenamed,
}) => {
    const { showToast } = useToast();
    const [members, setMembers] = useState<Member[]>([]);
    const [projectName, setProjectName] = useState(project?.name || '');
    const [savedName, setSavedName] = useState(project?.name || '');
    const [deleteConfirm, setDeleteConfirm] = useState('');
    const [confirmingRemoval, setConfirmingRemoval] = useState<string | null>(null);

    useEffect(() => {
        if (project && isOpen) {
            setProjectName(project.name);
            setSavedName(project.name);
            setDeleteConfirm('');
            setConfirmingRemoval(null);
            apiClient
                .get<Member[] | null>(`/project/${project.id}/members`)
                .then(res => setMembers(res.data ?? []))
                .catch(err => console.error('Failed to fetch members', err));
        }
    }, [project, isOpen]);

    if (!project) return null;

    const trimmedName = projectName.trim();

    const handleRename = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!trimmedName || trimmedName === savedName) return;
        try {
            await apiClient.put(`/project/${project.id}/rename`, { name: trimmedName });
            setSavedName(trimmedName);
            onProjectRenamed?.(project.id, trimmedName);
            showToast('Project renamed');
        } catch (err) {
            showToast(errorMessage(err, "Couldn't rename the project. Try again."), 'error');
        }
    };

    const handleDelete = async (e: React.FormEvent) => {
        e.preventDefault();
        if (deleteConfirm !== savedName) return;
        try {
            await apiClient.delete(`/project/${project.id}`);
            onProjectDeleted(project.id);
            onRequestClose();
            showToast(`Deleted ${savedName}`);
        } catch (err) {
            showToast(errorMessage(err, "Couldn't delete the project. Try again."), 'error');
        }
    };

    const handleRoleChange = async (memberId: string, newRole: 'editor' | 'viewer') => {
        try {
            await apiClient.put(`/project/${project.id}/members/${memberId}`, { role: newRole });
            setMembers(prev => prev.map(m => (m.userId === memberId ? { ...m, role: newRole } : m)));
            showToast('Role updated');
        } catch (err) {
            showToast(errorMessage(err, "Couldn't change the role. Try again."), 'error');
        }
    };

    const handleRemoveMember = async (memberId: string) => {
        try {
            await apiClient.delete(`/project/${project.id}/members/${memberId}`);
            setMembers(prev => prev.filter(m => m.userId !== memberId));
            showToast('Member removed');
        } catch (err) {
            showToast(errorMessage(err, "Couldn't remove the member. Try again."), 'error');
        } finally {
            setConfirmingRemoval(null);
        }
    };

    return (
        <Dialog isOpen={isOpen} onRequestClose={onRequestClose} title="Project settings" description={savedName}>
            <Section title="Name">
                <form onSubmit={handleRename} className="flex gap-2">
                    <label htmlFor="project-name" className="sr-only">Project name</label>
                    <input
                        id="project-name"
                        type="text"
                        value={projectName}
                        onChange={e => setProjectName(e.target.value)}
                        className="field-input"
                    />
                    <button type="submit" className="btn btn-secondary h-10" disabled={!trimmedName || trimmedName === savedName}>
                        Rename
                    </button>
                </form>
            </Section>

            <Section title="Members" hint={members.length ? `${members.length} ${members.length === 1 ? 'person' : 'people'} can open this project.` : undefined}>
                <ul className="-mx-2">
                    {members.map(member => (
                        <li key={member.userId} className="flex items-center gap-3 rounded-lg px-2 py-2">
                            <Avatar id={member.userId} name={member.username} />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[0.875rem] font-medium">
                                    {member.username}
                                    {member.userId === currentUser?.id && <span className="ml-1.5 font-normal text-muted">(you)</span>}
                                </p>
                                <p className="truncate text-[0.8125rem] text-muted">{member.email}</p>
                            </div>
                            {member.role === 'owner' ? (
                                <span className="badge">Owner</span>
                            ) : confirmingRemoval === member.userId ? (
                                <div className="flex items-center gap-1">
                                    <button type="button" onClick={() => setConfirmingRemoval(null)} className="btn btn-ghost btn-sm">
                                        Cancel
                                    </button>
                                    <button type="button" onClick={() => handleRemoveMember(member.userId)} className="btn btn-danger-soft btn-sm">
                                        Remove
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center gap-1">
                                    <div className="relative">
                                        <label htmlFor={`role-${member.userId}`} className="sr-only">Role for {member.username}</label>
                                        <select
                                            id={`role-${member.userId}`}
                                            value={member.role}
                                            onChange={e => handleRoleChange(member.userId, e.target.value as 'editor' | 'viewer')}
                                            className="field-input h-8 w-[6.75rem] text-[0.8125rem]"
                                        >
                                            <option value="editor">Can edit</option>
                                            <option value="viewer">Can view</option>
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute right-2.5 top-2 h-4 w-4 text-muted" aria-hidden />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmingRemoval(member.userId)}
                                        className="btn btn-ghost btn-icon btn-sm text-muted hover:!text-danger"
                                        aria-label={`Remove ${member.username}`}
                                        title={`Remove ${member.username}`}
                                    >
                                        <Trash2 />
                                    </button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            </Section>

            <Section
                title="Delete project"
                hint="Deletes its files, whiteboard and members for everyone. This can't be undone."
            >
                <form onSubmit={handleDelete} className="space-y-2">
                    <label htmlFor="delete-confirm" className="block text-[0.8125rem] text-ink-soft">
                        Type <strong className="font-semibold text-ink">{savedName}</strong> to confirm.
                    </label>
                    <div className="flex gap-2">
                        <input
                            id="delete-confirm"
                            type="text"
                            value={deleteConfirm}
                            onChange={e => setDeleteConfirm(e.target.value)}
                            className="field-input"
                            autoComplete="off"
                        />
                        <button type="submit" className="btn btn-danger h-10 shrink-0" disabled={deleteConfirm !== savedName}>
                            Delete project
                        </button>
                    </div>
                </form>
            </Section>
        </Dialog>
    );
};
