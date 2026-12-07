import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useContextMenu } from 'react-contexify';
import { FilePlus, Folder, FolderPlus } from 'lucide-react';
import apiClient from '../api/axios';
import { errorMessage } from '../api/errors';
import { useToast } from '../contexts/toast';
import FileTreeNode, { type FileNodeData } from './FileTreeNode';
import { fileIcon } from './fileIcon';
import FileContextMenu, { FILE_EXPLORER_MENU_ID } from './FileContextMenu';
import { Dialog } from './ui/Dialog';

interface FileExplorerProps {
    projectId: string;
    onFileSelect: (file: FileNodeData | null) => void;
    sendMessage: (message: object) => void;
    refetchTrigger: number;
    activeFileId: string | null;
    isReadOnly: boolean;
}

type InlineActionType = 'create-file' | 'create-folder' | 'rename';

interface InlineInputProps {
    type: InlineActionType | 'folder' | 'file';
    defaultValue?: string;
    onSubmit: (value: string) => void;
    onCancel: () => void;
}

const InlineInput: React.FC<InlineInputProps> = ({ type, defaultValue = '', onSubmit, onCancel }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
    }, []);
    const isFolder = type.includes('folder');
    return (
        <div className="flex h-7 items-center gap-1.5 px-1.5">
            <span className="w-3.5 shrink-0" aria-hidden />
            {isFolder ? <Folder className="h-4 w-4 shrink-0 text-muted" aria-hidden /> : fileIcon(defaultValue || 'file.js', 'h-4 w-4 shrink-0 text-muted')}
            <input
                ref={inputRef}
                type="text"
                aria-label={isFolder ? 'Folder name' : 'File name'}
                defaultValue={defaultValue}
                className="h-6 w-full min-w-0 rounded-[5px] border border-accent bg-surface px-1.5 text-[0.8125rem] text-ink outline-none ring-2 ring-accent-soft"
                onBlur={e => onSubmit(e.target.value)}
                onKeyDown={e => {
                    if (e.key === 'Enter') onSubmit(e.currentTarget.value);
                    if (e.key === 'Escape') onCancel();
                }}
            />
        </div>
    );
};

const FileExplorer: React.FC<FileExplorerProps> = ({ projectId, onFileSelect, sendMessage, refetchTrigger, activeFileId, isReadOnly }) => {
    const { showToast } = useToast();
    const [fileTree, setFileTree] = useState<FileNodeData[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);
    const [contextNode, setContextNode] = useState<FileNodeData | null>(null);
    const [inlineAction, setInlineAction] = useState<{ type: InlineActionType; parentId: string | null; nodeToRename?: FileNodeData } | null>(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const { show } = useContextMenu({ id: FILE_EXPLORER_MENU_ID });
    const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});

    const fetchFileTree = useCallback(() => {
        apiClient
            .get<FileNodeData[] | null>(`/project/${projectId}/files`)
            .then(res => setFileTree(res.data || []))
            .catch(err => console.error('Failed to fetch files:', err))
            .finally(() => setIsLoaded(true));
    }, [projectId]);

    useEffect(() => {
        fetchFileTree();
    }, [fetchFileTree, refetchTrigger]);

    // Folders are open unless they were explicitly closed.
    const ensureFolderIsOpen = (folderId: string) => {
        if (openFolders[folderId] === false) setOpenFolders(prev => ({ ...prev, [folderId]: true }));
    };

    const handleContextMenu = (event: React.MouseEvent, node: FileNodeData | null) => {
        event.preventDefault();
        event.stopPropagation();
        if (isReadOnly) return;
        setContextNode(node);
        show({ event });
    };

    const startCreate = (type: 'create-file' | 'create-folder', parentId: string | null) => {
        if (parentId) ensureFolderIsOpen(parentId);
        setInlineAction({ type, parentId });
    };

    const handleCreateFile = () => startCreate('create-file', contextNode?.isFolder ? contextNode.id : null);
    const handleCreateFolder = () => startCreate('create-folder', contextNode?.isFolder ? contextNode.id : null);
    const handleRename = () => {
        if (contextNode) setInlineAction({ type: 'rename', parentId: null, nodeToRename: contextNode });
    };
    const handleDeleteRequest = () => {
        if (contextNode) setIsDeleteModalOpen(true);
    };
    const handleToggleFolder = (folderId: string) => {
        setOpenFolders(prev => ({ ...prev, [folderId]: prev[folderId] === false }));
    };

    const confirmDelete = async () => {
        if (!contextNode) return;
        try {
            await apiClient.delete(`/file/${contextNode.id}`);
            sendMessage({ type: 'file_deleted', payload: { id: contextNode.id } });
            if (activeFileId === contextNode.id) onFileSelect(null);
            fetchFileTree();
            showToast(`Deleted ${contextNode.name}`);
        } catch (error) {
            showToast(errorMessage(error, `Couldn't delete ${contextNode.name}. Try again.`), 'error');
        }
        setIsDeleteModalOpen(false);
    };

    const submitInlineAction = async (rawName: string) => {
        const name = rawName.trim();
        if (!inlineAction || !name) {
            setInlineAction(null);
            return;
        }
        const { type, parentId, nodeToRename } = inlineAction;
        if (type === 'rename' && nodeToRename?.name === name) {
            setInlineAction(null);
            return;
        }
        try {
            if (type === 'rename' && nodeToRename) {
                await apiClient.put(`/file/${nodeToRename.id}/rename`, { newName: name });
                sendMessage({ type: 'file_renamed' });
            } else {
                await apiClient.post(`/project/${projectId}/files`, { parentId, isFolder: type === 'create-folder', name });
                sendMessage({ type: 'file_created' });
            }
            fetchFileTree();
        } catch (error) {
            showToast(errorMessage(error, `Couldn't save "${name}". A file with that name may already exist here.`), 'error');
        } finally {
            setInlineAction(null);
        }
    };

    const renderNodes = (nodes: FileNodeData[], parentId: string | null): React.ReactNode => (
        <>
            {nodes.map(node =>
                inlineAction?.type === 'rename' && inlineAction.nodeToRename?.id === node.id ? (
                    <InlineInput
                        key="rename-input"
                        type={node.isFolder ? 'folder' : 'file'}
                        defaultValue={node.name}
                        onSubmit={submitInlineAction}
                        onCancel={() => setInlineAction(null)}
                    />
                ) : (
                    <FileTreeNode
                        key={node.id}
                        node={node}
                        onNodeClick={onFileSelect}
                        activeFileId={activeFileId}
                        onContextMenu={handleContextMenu}
                        isOpen={openFolders[node.id] !== false}
                        onToggle={() => handleToggleFolder(node.id)}
                    >
                        {node.isFolder && renderNodes(node.children || [], node.id)}
                    </FileTreeNode>
                ),
            )}
            {inlineAction && inlineAction.type !== 'rename' && inlineAction.parentId === parentId && (
                <InlineInput type={inlineAction.type} onSubmit={submitInlineAction} onCancel={() => setInlineAction(null)} />
            )}
        </>
    );

    const isEmpty = isLoaded && fileTree.length === 0 && !inlineAction;

    return (
        <div className="flex h-full flex-col bg-surface">
            <div className="flex h-10 shrink-0 items-center justify-between border-b border-line pl-3.5 pr-1.5">
                <h2 className="text-[0.8125rem] font-semibold text-ink">Files</h2>
                {!isReadOnly && (
                    <div className="flex">
                        <button
                            type="button"
                            onClick={() => startCreate('create-file', null)}
                            className="btn btn-ghost btn-icon btn-sm h-7 w-7 text-muted"
                            title="New file"
                            aria-label="New file"
                        >
                            <FilePlus />
                        </button>
                        <button
                            type="button"
                            onClick={() => startCreate('create-folder', null)}
                            className="btn btn-ghost btn-icon btn-sm h-7 w-7 text-muted"
                            title="New folder"
                            aria-label="New folder"
                        >
                            <FolderPlus />
                        </button>
                    </div>
                )}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-1.5" onContextMenu={e => handleContextMenu(e, null)}>
                {renderNodes(fileTree, null)}
                {isEmpty && (
                    <div className="px-2 py-6 text-center">
                        <p className="text-[0.8125rem] text-muted">No files yet.</p>
                        {!isReadOnly && (
                            <button type="button" onClick={() => startCreate('create-file', null)} className="btn btn-secondary btn-sm mt-3">
                                <FilePlus />
                                New file
                            </button>
                        )}
                    </div>
                )}
            </div>
            <FileContextMenu
                clickedNode={contextNode}
                onRename={handleRename}
                onDelete={handleDeleteRequest}
                onCreateFile={handleCreateFile}
                onCreateFolder={handleCreateFolder}
            />
            <Dialog
                isOpen={isDeleteModalOpen}
                onRequestClose={() => setIsDeleteModalOpen(false)}
                size="sm"
                title={contextNode?.isFolder ? `Delete the ${contextNode.name} folder?` : `Delete ${contextNode?.name ?? 'this file'}?`}
                description={
                    contextNode?.isFolder
                        ? "Everything inside it is deleted for everyone in the project. This can't be undone."
                        : "It's deleted for everyone in the project. This can't be undone."
                }
                footer={
                    <>
                        <button type="button" onClick={() => setIsDeleteModalOpen(false)} className="btn btn-secondary">
                            Cancel
                        </button>
                        <button type="button" onClick={confirmDelete} className="btn btn-danger">
                            Delete
                        </button>
                    </>
                }
            />
        </div>
    );
};

export default FileExplorer;
