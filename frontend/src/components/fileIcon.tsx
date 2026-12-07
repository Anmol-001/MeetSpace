import { File, FileCode2, FileJson, FileText } from 'lucide-react';

const CODE_EXTENSIONS = new Set(['js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'go', 'py', 'java', 'c', 'cpp', 'rs', 'rb', 'php', 'html', 'css', 'sh']);

export function fileIcon(name: string, className?: string) {
    const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
    if (CODE_EXTENSIONS.has(ext)) return <FileCode2 className={className} aria-hidden />;
    if (ext === 'json') return <FileJson className={className} aria-hidden />;
    if (ext === 'md' || ext === 'txt') return <FileText className={className} aria-hidden />;
    return <File className={className} aria-hidden />;
}
