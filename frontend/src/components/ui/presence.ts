// Every collaborator gets a stable color, used for their avatar and cursor.
// All hues keep white initials readable (at least 4.5:1).
export const PRESENCE_COLORS = [
    '#2563eb', // blue
    '#c4432b', // vermilion
    '#0e7c86', // teal
    '#6e56cf', // violet
    '#b55c00', // amber
    '#2f7d32', // green
    '#b83280', // magenta
    '#52606d', // slate
];

export function presenceColor(id: string): string {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = (hash * 31 + id.charCodeAt(i)) | 0;
    }
    return PRESENCE_COLORS[Math.abs(hash) % PRESENCE_COLORS.length];
}

export function initials(name: string): string {
    const parts = name.trim().split(/[\s._-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.trim().slice(0, 2).toUpperCase() || '?';
}
