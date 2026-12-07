import React from 'react';
import clsx from 'clsx';
import { ChevronRight, Folder, FolderOpen } from 'lucide-react';
import { fileIcon } from './fileIcon';

export interface FileNodeData {
    id: string;
    name: string;
    isFolder: boolean;
    children?: FileNodeData[];
    parentId?: string | null;
}

interface FileTreeNodeProps {
    node: FileNodeData;
    onNodeClick: (node: FileNodeData) => void;
    activeFileId: string | null;
    onContextMenu: (event: React.MouseEvent, node: FileNodeData) => void;
    children?: React.ReactNode;
    isOpen: boolean;
    onToggle: () => void;
}

const rowClass =
    'flex h-7 w-full items-center gap-1.5 rounded-md px-1.5 text-left text-[0.8125rem] transition-colors focus-visible:outline-offset-[-2px]';

const FileTreeNode: React.FC<FileTreeNodeProps> = ({ node, onNodeClick, activeFileId, onContextMenu, children, isOpen, onToggle }) => {
    if (node.isFolder) {
        return (
            <div>
                <button
                    type="button"
                    onClick={onToggle}
                    onContextMenu={e => onContextMenu(e, node)}
                    aria-expanded={isOpen}
                    className={clsx(rowClass, 'text-ink-soft hover:bg-subtle hover:text-ink')}
                >
                    <ChevronRight
                        className={clsx('h-3.5 w-3.5 shrink-0 text-muted transition-transform', isOpen && 'rotate-90')}
                        aria-hidden
                    />
                    {isOpen ? (
                        <FolderOpen className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                    ) : (
                        <Folder className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                    )}
                    <span className="truncate">{node.name}</span>
                </button>
                {isOpen && <div className="ml-[13px] border-l border-line pl-[5px]">{children}</div>}
            </div>
        );
    }

    const isActive = node.id === activeFileId;
    return (
        <button
            type="button"
            onContextMenu={e => onContextMenu(e, node)}
            onClick={() => onNodeClick(node)}
            aria-current={isActive ? 'true' : undefined}
            className={clsx(
                rowClass,
                isActive ? 'bg-accent-soft font-medium text-ink' : 'text-ink-soft hover:bg-subtle hover:text-ink',
            )}
        >
            <span className="w-3.5 shrink-0" aria-hidden />
            {fileIcon(node.name, clsx('h-4 w-4 shrink-0', isActive ? 'text-accent' : 'text-muted'))}
            <span className="truncate">{node.name}</span>
        </button>
    );
};

export default FileTreeNode;
