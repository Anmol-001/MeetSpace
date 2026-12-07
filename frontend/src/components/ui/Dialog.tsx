import React from 'react';
import Modal from 'react-modal';
import clsx from 'clsx';
import { X } from 'lucide-react';

interface DialogProps {
    isOpen: boolean;
    onRequestClose: () => void;
    title: string;
    description?: React.ReactNode;
    size?: 'sm' | 'md';
    children?: React.ReactNode;
    footer?: React.ReactNode;
}

/** The one modal style used across the app. */
export const Dialog: React.FC<DialogProps> = ({ isOpen, onRequestClose, title, description, size = 'md', children, footer }) => (
    <Modal
        isOpen={isOpen}
        onRequestClose={onRequestClose}
        contentLabel={title}
        closeTimeoutMS={140}
        overlayClassName="ms-modal-overlay"
        className={clsx('ms-modal', size === 'sm' ? 'max-w-[26rem]' : 'max-w-[34rem]')}
    >
        <div className="flex items-start justify-between gap-4 px-6 pt-5">
            <div className="min-w-0">
                <h2 className="text-base font-semibold leading-6 tracking-[-0.005em]">{title}</h2>
                {description && <div className="mt-1 text-[0.8125rem] leading-5 text-muted">{description}</div>}
            </div>
            <button type="button" onClick={onRequestClose} className="btn btn-ghost btn-icon btn-sm -mr-2 -mt-0.5" aria-label="Close">
                <X />
            </button>
        </div>
        {children && <div className="px-6 pb-6 pt-5">{children}</div>}
        {footer && <div className="flex justify-end gap-2 px-6 pb-5 pt-1">{footer}</div>}
    </Modal>
);
