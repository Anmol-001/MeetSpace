import apiClient from '../api/axios';
import { errorMessage } from '../api/errors';
import type { ToastContextValue } from '../contexts/toast';

/** Creates an invite link for a project, copies it and reports the result. */
export async function copyInviteLink(projectId: string, showToast: ToastContextValue['showToast']) {
    let link: string;
    try {
        const response = await apiClient.post(`/project/${projectId}/invites`);
        link = `${window.location.origin}/invite/${response.data.inviteCode}`;
    } catch (error) {
        showToast(errorMessage(error, 'Only project owners can create invite links.'), 'error');
        return;
    }
    try {
        await navigator.clipboard.writeText(link);
        showToast('Invite link copied');
    } catch {
        // Clipboard access can be blocked (e.g. on plain http); show the link instead.
        showToast(`Invite link: ${link}`, 'info');
    }
}
