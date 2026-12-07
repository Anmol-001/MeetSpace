import React from 'react';
import { Menu, Item, Separator } from 'react-contexify';
import { FilePlus, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import { type FileNodeData } from './FileTreeNode';

export const FILE_EXPLORER_MENU_ID = 'file-explorer-menu';

interface FileContextMenuProps {
    onRename: () => void;
    onDelete: () => void;
    onCreateFile: () => void;
    onCreateFolder: () => void;
    clickedNode: FileNodeData | null;
}

const Label: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
    <span className="flex items-center gap-2.5">
        <span className="flex h-[15px] w-[15px] items-center justify-center [&_svg]:h-[15px] [&_svg]:w-[15px]">{icon}</span>
        {children}
    </span>
);

const FileContextMenu: React.FC<FileContextMenuProps> = ({ onRename, onDelete, onCreateFile, onCreateFolder, clickedNode }) => {
    const canCreateHere = clickedNode === null || clickedNode.isFolder;

    return (
        <Menu id={FILE_EXPLORER_MENU_ID} animation={false}>
            {canCreateHere && (
                <Item onClick={onCreateFile}>
                    <Label icon={<FilePlus />}>New file</Label>
                </Item>
            )}
            {canCreateHere && (
                <Item onClick={onCreateFolder}>
                    <Label icon={<FolderPlus />}>New folder</Label>
                </Item>
            )}
            {clickedNode && canCreateHere && <Separator />}
            {clickedNode && (
                <Item onClick={onRename}>
                    <Label icon={<Pencil />}>Rename</Label>
                </Item>
            )}
            {clickedNode && (
                <Item onClick={onDelete} className="ms-menu-danger">
                    <Label icon={<Trash2 />}>Delete</Label>
                </Item>
            )}
        </Menu>
    );
};

export default FileContextMenu;
