import React, { useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import Split from 'react-split';
import clsx from 'clsx';
import { ArrowLeft, Code2, FileCode2, FolderTree, Play, Save, Settings, Shapes } from 'lucide-react';
import Editor, { type BeforeMount, type OnChange, type OnMount } from '@monaco-editor/react';
import type * as monaco from 'monaco-editor';
import { ProjectSettingsModal } from '../components/ProjectSettingsModal';
import useWebSocket from '../hooks/useWebSocket';
import useMediaQuery from '../hooks/useMediaQuery';
import PresenceBar from '../components/PresenceBar';
import Whiteboard from '../components/Whiteboard';
import FileExplorer from '../components/FileExplorer';
import { type FileNodeData } from '../components/FileTreeNode';
import { fileIcon } from '../components/fileIcon';
import { type UserPresence } from '../types';
import apiClient from '../api/axios';
import { errorMessage } from '../api/errors';
import { WebRTCCall } from '../components/WebRTCCall';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/theme';
import { useToast } from '../contexts/toast';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { copyInviteLink } from '../components/inviteLink';

export type CallState = 'idle' | 'connecting' | 'connected' | 'failed';
type Role = 'owner' | 'editor' | 'viewer';
type View = 'code' | 'whiteboard';

const ROLE_LABEL: Record<Role, string> = { owner: 'Owner', editor: 'Can edit', viewer: 'View only' };

// Editor themes that sit on the app's own surfaces.
const defineEditorThemes: BeforeMount = m => {
    m.editor.defineTheme('meetspace-light', {
        base: 'vs',
        inherit: true,
        rules: [{ token: 'comment', foreground: '8a919c', fontStyle: 'italic' }],
        colors: {
            'editor.background': '#ffffff',
            'editorLineNumber.foreground': '#b3b9c2',
            'editorLineNumber.activeForeground': '#17191e',
            'editor.lineHighlightBackground': '#f4f5f7',
            'editor.lineHighlightBorder': '#00000000',
            'editor.selectionBackground': '#3355e626',
            'editorIndentGuide.background1': '#eceef1',
            'editorCursor.foreground': '#3355e6',
            'editorWidget.background': '#ffffff',
            'editorWidget.border': '#e3e6ea',
        },
    });
    m.editor.defineTheme('meetspace-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [{ token: 'comment', foreground: '6f7682', fontStyle: 'italic' }],
        colors: {
            'editor.background': '#1a1d22',
            'editorLineNumber.foreground': '#4d535d',
            'editorLineNumber.activeForeground': '#eceef2',
            'editor.lineHighlightBackground': '#21252b',
            'editor.lineHighlightBorder': '#00000000',
            'editor.selectionBackground': '#7a93ff33',
            'editorIndentGuide.background1': '#262a31',
            'editorCursor.foreground': '#7a93ff',
            'editorWidget.background': '#21252b',
            'editorWidget.border': '#2c3139',
        },
    });
};

const ProjectWorkspacePage: React.FC = () => {
    const navigate = useNavigate();
    const { projectId } = useParams<{ projectId: string }>();
    const { user } = useAuth();
    const { theme } = useTheme();
    const { showToast } = useToast();
    const userId = user?.id || '';
    const [activeView, setActiveView] = useState<View>('code');
    const { messages, isConnected, sendMessage } = useWebSocket(projectId);

    const [projectName, setProjectName] = useState<string>('');
    const [onlineUsers, setOnlineUsers] = useState<UserPresence[]>([]);
    const [output, setOutput] = useState<string>('');
    const [isExecuting, setIsExecuting] = useState(false);

    const [activeFile, setActiveFile] = useState<FileNodeData | null>(null);
    const [editorContent, setEditorContent] = useState<string | null>(null);
    const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
    const isApplyingRemoteChange = useRef(false);
    const [refetchTrigger, setRefetchTrigger] = useState(0);

    const [isInCall, setIsInCall] = useState(false);
    const [callId, setCallId] = useState(0);
    const [userRole, setUserRole] = useState<Role | null>(null);
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const isNarrow = useMediaQuery('(max-width: 767px)');
    const [showFiles, setShowFiles] = useState(false);

    useEffect(() => {
        if (!projectId) return;
        apiClient
            .get(`/project/${projectId}/role`)
            .then(response => setUserRole(response.data.role))
            .catch(error => console.error('Failed to fetch user role', error));
        apiClient
            .get<{ id: string; name: string }[] | null>('/projects')
            .then(response => setProjectName(response.data?.find(p => p.id === projectId)?.name ?? ''))
            .catch(() => setProjectName(''));
    }, [projectId]);

    const isEditorOrOwner = userRole === 'owner' || userRole === 'editor';

    useEffect(() => {
        const latestMessage = messages.at(-1);
        if (!latestMessage) return;

        switch (latestMessage.type) {
            case 'presence_update':
                setOnlineUsers(latestMessage.payload.users);
                break;
            case 'file_created':
            case 'file_renamed':
                setRefetchTrigger(c => c + 1);
                break;
            case 'file_deleted': {
                setRefetchTrigger(c => c + 1);
                if (activeFile?.id === latestMessage.payload.id) setActiveFile(null);
                break;
            }
            case 'editor_update': {
                const { fileId, content } = latestMessage.payload;
                if (activeFile?.id === fileId) {
                    setEditorContent(content);
                    if (editorRef.current && editorRef.current.getValue() !== content) {
                        isApplyingRemoteChange.current = true;
                        const pos = editorRef.current.getPosition();
                        editorRef.current.setValue(content);
                        if (pos) editorRef.current.setPosition(pos);
                    }
                }
                break;
            }
            case 'permission_updated': {
                const newRole: Role = latestMessage.payload.newRole;
                showToast(`The owner changed your access to: ${ROLE_LABEL[newRole] ?? newRole}`, 'info');
                setUserRole(newRole);
                break;
            }
            case 'force_disconnect':
                showToast(latestMessage.payload.reason, 'info');
                navigate('/dashboard');
                break;
        }
    }, [messages, activeFile, navigate, showToast]);

    const handleProjectDeleted = () => {
        setIsSettingsModalOpen(false);
        navigate('/dashboard');
    };

    const handleJoinLeaveCall = () => {
        setIsInCall(prev => {
            if (!prev) setCallId(id => id + 1);
            return !prev;
        });
    };

    const handleFileSelect = (file: FileNodeData | null) => {
        if (!file) {
            setActiveFile(null);
            return;
        }
        if (activeFile?.id === file.id) return;
        setActiveFile(file);
        setEditorContent(null);
        sendMessage({ type: 'request_file_content', payload: { fileId: file.id } });
    };

    const handleEditorChange: OnChange = value => {
        if (isApplyingRemoteChange.current) {
            isApplyingRemoteChange.current = false;
            return;
        }
        if (activeFile && value !== undefined) {
            setEditorContent(value);
            sendMessage({ type: 'editor_update', payload: { fileId: activeFile.id, content: value } });
        }
    };

    const handleRunCode = async () => {
        if (!activeFile || activeFile.isFolder || !editorRef.current) return;
        setIsExecuting(true);
        setOutput('');
        const code = editorRef.current.getValue();
        try {
            const response = await apiClient.post(`/project/${projectId}/execute`, { language: 'javascript', code });
            setOutput(response.data.output);
        } catch (error) {
            setOutput(errorMessage(error, 'The code could not be run. Try again.'));
        } finally {
            setIsExecuting(false);
        }
    };

    const handleSaveCode = async () => {
        if (!activeFile || editorContent === null || !isEditorOrOwner) return;
        try {
            await apiClient.put(`/file/${activeFile.id}/content`, { content: editorContent });
            showToast(`Saved ${activeFile.name}`);
        } catch (error) {
            showToast(errorMessage(error, `Couldn't save ${activeFile.name}. Check your connection and try again.`), 'error');
        }
    };

    // Ctrl/Cmd+S saves; the ref keeps the shortcut pointed at the latest handler.
    const saveRef = useRef(handleSaveCode);
    saveRef.current = handleSaveCode;

    const handleEditorMount: OnMount = (editor, m) => {
        editorRef.current = editor;
        editor.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.KeyS, () => saveRef.current());
        editor.focus();
        // Re-measure once the code font has loaded so the cursor lines up.
        document.fonts?.ready.then(() => m.editor.remeasureFonts());
    };

    const title = projectName || 'Project';

    const filesPanel = projectId ? (
        <FileExplorer
            projectId={projectId}
            onFileSelect={file => {
                handleFileSelect(file);
                if (file && !file.isFolder) setShowFiles(false);
            }}
            sendMessage={sendMessage}
            refetchTrigger={refetchTrigger}
            activeFileId={activeFile?.id || null}
            isReadOnly={!isEditorOrOwner}
        />
    ) : null;

    const editorPanel = (
        <section className={clsx('flex min-w-0 flex-col bg-surface', isNarrow && 'flex-1')} aria-label="Editor">
            <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-line pl-3.5 pr-1.5">
                {isNarrow && (
                    <button
                        type="button"
                        onClick={() => setShowFiles(v => !v)}
                        aria-expanded={showFiles}
                        className="btn btn-ghost btn-icon btn-sm -ml-2 shrink-0"
                        aria-label={showFiles ? 'Hide files' : 'Show files'}
                        title={showFiles ? 'Hide files' : 'Show files'}
                    >
                        <FolderTree />
                    </button>
                )}
                <span className="flex min-w-0 flex-1 items-center gap-2 text-[0.8125rem] font-medium">
                    {activeFile ? (
                        <>
                            {fileIcon(activeFile.name, 'h-4 w-4 shrink-0 text-accent')}
                            <span className="truncate">{activeFile.name}</span>
                        </>
                    ) : (
                        <span className="text-muted">No file open</span>
                    )}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                    <button
                        type="button"
                        onClick={handleSaveCode}
                        disabled={!isEditorOrOwner || !activeFile || editorContent === null}
                        className="btn btn-ghost btn-sm"
                        title="Save (Ctrl+S)"
                    >
                        <Save />
                        Save
                    </button>
                    <button
                        type="button"
                        onClick={handleRunCode}
                        disabled={isExecuting || !isEditorOrOwner || !activeFile || editorContent === null}
                        className="btn btn-primary btn-sm"
                    >
                        {isExecuting ? <span className="spinner" aria-hidden /> : <Play className="fill-current" />}
                        {isExecuting ? 'Running…' : 'Run'}
                    </button>
                </div>
            </div>

            <div className="relative min-h-0 flex-1">
                {!activeFile && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-subtle text-muted">
                            <FileCode2 className="h-5 w-5" aria-hidden />
                        </span>
                        <p className="mt-4 font-medium">Open a file to start editing</p>
                        <p className="mt-1 max-w-[20rem] text-[0.8125rem] text-muted">
                            {isEditorOrOwner
                                ? 'Pick one from Files or create a new one. Edits show up for everyone as you type.'
                                : 'Pick one from Files to read it. You can view this project but not edit it.'}
                        </p>
                    </div>
                )}
                {activeFile && editorContent === null && (
                    <div className="absolute inset-0 flex items-center justify-center gap-2 text-[0.875rem] text-muted">
                        <span className="spinner" aria-hidden />
                        Opening {activeFile.name}…
                    </div>
                )}
                {activeFile && editorContent !== null && (
                    <div className="absolute inset-0">
                        <Editor
                            key={activeFile.id}
                            height="100%"
                            language="javascript"
                            theme={theme === 'dark' ? 'meetspace-dark' : 'meetspace-light'}
                            beforeMount={defineEditorThemes}
                            onMount={handleEditorMount}
                            onChange={handleEditorChange}
                            value={editorContent}
                            loading={<span className="spinner text-muted" aria-label="Loading editor" />}
                            options={{
                                readOnly: !isEditorOrOwner,
                                fontFamily: '"JetBrains Mono Variable", ui-monospace, Menlo, monospace',
                                fontSize: 13,
                                lineHeight: 21,
                                fontLigatures: false,
                                minimap: { enabled: false },
                                padding: { top: 14, bottom: 14 },
                                scrollBeyondLastLine: false,
                                overviewRulerBorder: false,
                                hideCursorInOverviewRuler: true,
                                renderLineHighlight: 'line',
                                cursorBlinking: 'smooth',
                                smoothScrolling: true,
                                lineNumbersMinChars: 3,
                                scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
                            }}
                        />
                    </div>
                )}
            </div>
        </section>
    );

    const outputPanel = (
        <section className={clsx('flex min-w-0 flex-col bg-surface', isNarrow && 'h-40 shrink-0 border-t border-line')} aria-label="Output">
            <div className="flex h-10 shrink-0 items-center justify-between border-b border-line pl-3.5 pr-1.5">
                <h2 className="text-[0.8125rem] font-semibold">Output</h2>
                {output && !isExecuting && (
                    <button type="button" onClick={() => setOutput('')} className="btn btn-ghost btn-sm h-7 text-muted">
                        Clear
                    </button>
                )}
            </div>
            <div className="min-h-0 flex-1 overflow-auto px-3.5 py-3">
                {isExecuting ? (
                    <p className="flex items-center gap-2 text-[0.8125rem] text-muted">
                        <span className="spinner" aria-hidden />
                        Running {activeFile?.name}…
                    </p>
                ) : output ? (
                    <pre className="whitespace-pre-wrap break-words font-mono text-[0.78rem] leading-[1.7] text-ink-soft">{output}</pre>
                ) : (
                    <p className="text-[0.8125rem] text-muted">Run a file to see its output here.</p>
                )}
            </div>
        </section>
    );

    const whiteboardPanel = (
        <Whiteboard isReadOnly={!isEditorOrOwner} projectId={projectId} sendMessage={sendMessage} messages={messages} />
    );


    return (
        <div className="flex h-dvh flex-col bg-canvas text-ink">
            {/* Top bar */}
            <header className="grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 border-b border-line bg-surface px-2 sm:gap-3 sm:px-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                <div className="flex min-w-0 items-center gap-1.5">
                    <Link to="/dashboard" className="btn btn-ghost btn-icon btn-sm shrink-0" aria-label="All projects" title="All projects">
                        <ArrowLeft />
                    </Link>
                    <span className="h-5 w-px shrink-0 bg-line" aria-hidden />
                    <h1 className="truncate pl-1.5 text-[0.9375rem] font-semibold tracking-[-0.01em]" title={title}>
                        {title}
                    </h1>
                    {userRole === 'viewer' && <span className="badge ml-1 shrink-0">View only</span>}
                </div>

                <div className="segmented" role="group" aria-label="Workspace view">
                    <button type="button" aria-pressed={activeView === 'code'} onClick={() => setActiveView('code')} aria-label="Code" title="Code">
                        <Code2 aria-hidden />
                        <span className="hidden sm:inline">Code</span>
                    </button>
                    <button type="button" aria-pressed={activeView === 'whiteboard'} onClick={() => setActiveView('whiteboard')} aria-label="Whiteboard" title="Whiteboard">
                        <Shapes aria-hidden />
                        <span className="hidden sm:inline">Whiteboard</span>
                    </button>
                </div>

                <div className="flex min-w-0 items-center justify-end gap-1 sm:gap-1.5">
                    <PresenceBar
                        canInvite={userRole === 'owner'}
                        onInviteClick={() => projectId && copyInviteLink(projectId, showToast)}
                        users={onlineUsers}
                        isInCall={isInCall}
                        onJoinLeaveCall={handleJoinLeaveCall}
                    />
                    <span className="mx-0.5 hidden h-5 w-px bg-line sm:block" aria-hidden />
                    {userRole === 'owner' && (
                        <button
                            type="button"
                            onClick={() => setIsSettingsModalOpen(true)}
                            className="btn btn-ghost btn-icon btn-sm"
                            title="Project settings"
                            aria-label="Project settings"
                        >
                            <Settings />
                        </button>
                    )}
                    <ThemeToggle />
                </div>
            </header>

            {isInCall && user && (
                <WebRTCCall
                    userId={userId}
                    key={callId}
                    messages={messages}
                    sendMessage={sendMessage}
                    onCallEnd={() => setIsInCall(false)}
                />
            )}

            {/* Files | editor + output, or whiteboard */}
            {isNarrow ? (
                <div className="flex min-h-0 flex-1 flex-col">
                    {showFiles && <div className="max-h-[42%] shrink-0 overflow-hidden border-b border-line">{filesPanel}</div>}
                    {activeView === 'code' ? (
                        <>
                            <div className="flex min-h-0 flex-1">{editorPanel}</div>
                            {outputPanel}
                        </>
                    ) : (
                        whiteboardPanel
                    )}
                </div>
            ) : (
                <Split className="flex min-h-0 flex-1" sizes={[18, 82]} minSize={[190, 420]} gutterSize={6} direction="horizontal">
                    <aside className="min-w-0 overflow-hidden" aria-label="Files">
                        {filesPanel}
                    </aside>
                    <div className="flex min-w-0 flex-col">
                        {activeView === 'code' ? (
                            <Split className="flex h-full" sizes={[68, 32]} minSize={[320, 220]} gutterSize={6} direction="horizontal">
                                {editorPanel}
                                {outputPanel}
                            </Split>
                        ) : (
                            whiteboardPanel
                        )}
                    </div>
                </Split>
            )}

            {/* Status bar */}
            <footer className="flex h-7 shrink-0 items-center justify-between gap-4 border-t border-line bg-surface px-3.5 text-[0.75rem] text-muted">
                <span className="flex min-w-0 items-center gap-1.5" role="status">
                    <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', isConnected ? 'bg-live' : 'bg-danger')} aria-hidden />
                    <span className="truncate">{isConnected ? 'Connected' : 'Disconnected. Refresh the page to reconnect.'}</span>
                </span>
                <span className="flex shrink-0 items-center gap-4">
                    {onlineUsers.length > 0 && <span>{onlineUsers.length} online</span>}
                    {activeView === 'code' && activeFile && <span>JavaScript</span>}
                    {userRole && <span>{ROLE_LABEL[userRole]}</span>}
                </span>
            </footer>

            <ProjectSettingsModal
                isOpen={isSettingsModalOpen}
                onRequestClose={() => setIsSettingsModalOpen(false)}
                project={projectId ? { id: projectId, name: projectName || title } : null}
                currentUser={user}
                onProjectDeleted={handleProjectDeleted}
                onProjectRenamed={(_, name) => setProjectName(name)}
            />
        </div>
    );
};

export default ProjectWorkspacePage;
