import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FolderPlus, Link2, Plus, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/toast';
import apiClient from '../api/axios';
import { errorMessage } from '../api/errors';
import { AppHeader } from '../components/AppHeader';
import { ProjectSettingsModal } from '../components/ProjectSettingsModal';
import { copyInviteLink } from '../components/inviteLink';

interface Project {
    id: string;
    name: string;
    createdAt: string;
}

const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const DashboardPage: React.FC = () => {
    const { user } = useAuth();
    const { showToast } = useToast();
    const [projects, setProjects] = useState<Project[]>([]);
    const [newProjectName, setNewProjectName] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const fetchProjects = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await apiClient.get<Project[] | null>('/projects');
            setProjects(response.data ?? []);
            setLoadError(null);
        } catch (err) {
            setLoadError(errorMessage(err, "Couldn't load your projects."));
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProjects();
    }, [fetchProjects]);

    const handleCreateProject = async (e: React.FormEvent) => {
        e.preventDefault();
        const name = newProjectName.trim();
        if (!name) return;
        setIsCreating(true);
        try {
            await apiClient.post('/projects', { name });
            setNewProjectName('');
            showToast(`Created ${name}`);
            fetchProjects();
        } catch (err) {
            showToast(errorMessage(err, "Couldn't create the project. Try again."), 'error');
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <div className="min-h-dvh bg-canvas">
            <AppHeader />

            <main className="mx-auto max-w-[56rem] px-4 pb-20 pt-10 sm:px-6">
                <h1 className="text-[1.625rem] font-semibold tracking-[-0.02em]">Projects</h1>
                <p className="mt-1 text-[0.9375rem] text-muted">
                    {user ? `Hi ${user.username}. ` : ''}Open a project to code, sketch and talk with your team.
                </p>

                <form onSubmit={handleCreateProject} className="mt-7 flex max-w-[34rem] gap-2">
                    <label htmlFor="new-project" className="sr-only">New project name</label>
                    <input
                        id="new-project"
                        type="text"
                        value={newProjectName}
                        onChange={e => setNewProjectName(e.target.value)}
                        placeholder="New project name"
                        className="field-input"
                    />
                    <button type="submit" className="btn btn-primary h-10 shrink-0" disabled={!newProjectName.trim() || isCreating}>
                        {isCreating ? <span className="spinner" aria-hidden /> : <Plus />}
                        <span className="sm:hidden">Create</span>
                        <span className="hidden sm:inline">Create project</span>
                    </button>
                </form>

                <section aria-label="Your projects" className="mt-8 overflow-hidden rounded-xl border border-line bg-surface">
                    {isLoading && projects.length === 0 && (
                        <div aria-busy="true" aria-label="Loading projects">
                            {[0, 1, 2].map(i => (
                                <div key={i} className="flex items-center gap-3.5 border-b border-line px-4 py-3.5 last:border-b-0">
                                    <span className="h-9 w-9 rounded-lg bg-subtle" />
                                    <span className="flex-1 space-y-2">
                                        <span className="block h-3 w-40 rounded bg-subtle" />
                                        <span className="block h-2.5 w-24 rounded bg-subtle" />
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {loadError && !isLoading && (
                        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-6">
                            <p className="text-[0.875rem] text-ink">{loadError}</p>
                            <button type="button" onClick={fetchProjects} className="btn btn-secondary btn-sm">Try again</button>
                        </div>
                    )}

                    {!isLoading && !loadError && projects.length === 0 && (
                        <div className="flex flex-col items-center px-6 py-16 text-center">
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-subtle text-muted">
                                <FolderPlus className="h-5 w-5" aria-hidden />
                            </span>
                            <p className="mt-4 font-medium text-ink">No projects yet</p>
                            <p className="mt-1 max-w-[22rem] text-[0.875rem] text-muted">
                                Name your first project above to create it, or open an invite link from a teammate.
                            </p>
                        </div>
                    )}

                    {projects.map(project => (
                        <div
                            key={project.id}
                            className="group relative flex items-center gap-3.5 border-b border-line px-4 py-3 transition-colors last:border-b-0 hover:bg-subtle/60 has-[a:focus-visible]:bg-subtle/60 has-[a:focus-visible]:shadow-[inset_0_0_0_2px_var(--ms-accent)]"
                        >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-[0.8125rem] font-semibold uppercase text-ink-soft">
                                {project.name.trim().charAt(0) || '#'}
                            </span>
                            <div className="min-w-0 flex-1">
                                <Link
                                    to={`/projects/${project.id}`}
                                    className="block truncate font-medium text-ink outline-none after:absolute after:inset-0 after:content-['']"
                                >
                                    {project.name}
                                </Link>
                                <p className="text-[0.8125rem] text-muted">Created {formatDate(project.createdAt)}</p>
                            </div>
                            <div className="relative z-10 flex items-center gap-0.5">
                                <button
                                    type="button"
                                    onClick={() => copyInviteLink(project.id, showToast)}
                                    className="btn btn-ghost btn-sm"
                                    title="Copy an invite link for this project"
                                    aria-label={`Copy invite link for ${project.name}`}
                                >
                                    <Link2 />
                                    <span className="hidden sm:inline">Invite</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedProject(project);
                                        setIsSettingsOpen(true);
                                    }}
                                    className="btn btn-ghost btn-icon btn-sm"
                                    aria-label={`Project settings for ${project.name}`}
                                    title="Project settings"
                                >
                                    <Settings />
                                </button>
                            </div>
                        </div>
                    ))}
                </section>
            </main>

            <ProjectSettingsModal
                isOpen={isSettingsOpen}
                onRequestClose={() => setIsSettingsOpen(false)}
                project={selectedProject}
                currentUser={user}
                onProjectDeleted={id => setProjects(prev => prev.filter(p => p.id !== id))}
                onProjectRenamed={(id, name) => setProjects(prev => prev.map(p => (p.id === id ? { ...p, name } : p)))}
            />
        </div>
    );
};

export default DashboardPage;
