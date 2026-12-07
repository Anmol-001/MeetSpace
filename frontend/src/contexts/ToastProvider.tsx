import { useCallback, useRef, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { ToastContext, type ToastKind } from './toast';

interface Toast {
    id: number;
    message: string;
    kind: ToastKind;
}

const ICONS = {
    success: <CircleCheck className="h-4 w-4 text-live" aria-hidden />,
    error: <CircleAlert className="h-4 w-4 text-danger" aria-hidden />,
    info: <Info className="h-4 w-4 text-muted" aria-hidden />,
};

export const ToastProvider = ({ children }: { children: ReactNode }) => {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const nextId = useRef(0);

    const showToast = useCallback((message: string, kind: ToastKind = 'success') => {
        const id = ++nextId.current;
        setToasts(current => [...current.slice(-2), { id, message, kind }]);
        window.setTimeout(() => {
            setToasts(current => current.filter(t => t.id !== id));
        }, kind === 'error' ? 5000 : 2800);
    }, []);

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            <div
                aria-live="polite"
                className="pointer-events-none fixed inset-x-0 bottom-10 z-[70] flex flex-col items-center gap-2 px-4"
            >
                {toasts.map(toast => (
                    <div
                        key={toast.id}
                        role={toast.kind === 'error' ? 'alert' : 'status'}
                        className="ms-toast pointer-events-auto flex max-w-md items-center gap-2.5 rounded-[10px] border border-line bg-raised px-3.5 py-2.5 text-[0.8125rem] font-medium text-ink shadow-pop"
                    >
                        {ICONS[toast.kind]}
                        <span>{toast.message}</span>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};
