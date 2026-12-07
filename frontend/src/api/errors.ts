import { isAxiosError } from 'axios';

/** Turns an API error into a sentence that says what went wrong. */
export function errorMessage(error: unknown, fallback: string): string {
    if (isAxiosError(error)) {
        if (!error.response) return "Can't reach the server. Check your connection and try again.";
        const data = error.response.data;
        if (typeof data === 'string' && data.trim()) return data.trim();
        if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') {
            return data.message;
        }
    }
    return fallback;
}
