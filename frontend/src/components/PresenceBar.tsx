import React from 'react';
import { Mic, PhoneOff, UserPlus } from 'lucide-react';
import { type UserPresence } from '../types';
import { AvatarStack } from './ui/Avatar';

interface PresenceBarProps {
    users: UserPresence[];
    isInCall: boolean;
    onJoinLeaveCall: () => void;
    canInvite: boolean;
    onInviteClick: () => void;
}

/** Who's here, plus the invite and voice controls, for the workspace top bar. */
const PresenceBar: React.FC<PresenceBarProps> = ({ users, isInCall, onJoinLeaveCall, canInvite, onInviteClick }) => (
    <div className="flex items-center gap-2">
        {users.length > 0 && (
            <div className="mr-1 hidden md:block">
                <AvatarStack people={users.map(u => ({ id: u.userId, name: u.username }))} />
            </div>
        )}

        {canInvite && (
            <button type="button" onClick={onInviteClick} className="btn btn-secondary btn-sm" title="Copy an invite link" aria-label="Invite">
                <UserPlus />
                <span className="hidden lg:inline">Invite</span>
            </button>
        )}

        {isInCall ? (
            <div className="flex h-8 items-center gap-2 rounded-[8px] bg-live-soft pl-2.5 pr-1" role="status">
                <span className="live-dot" aria-hidden />
                <span className="hidden text-[0.8125rem] font-semibold text-live sm:inline">In voice</span>
                <button
                    type="button"
                    onClick={onJoinLeaveCall}
                    className="btn btn-sm h-6 gap-1 rounded-[6px] bg-surface px-2 text-[0.75rem] text-danger shadow-[0_0_0_1px_var(--ms-line)] hover:bg-danger-soft"
                >
                    <PhoneOff className="!h-3.5 !w-3.5" />
                    Leave
                </button>
            </div>
        ) : (
            <button type="button" onClick={onJoinLeaveCall} className="btn btn-secondary btn-sm" aria-label="Join voice" title="Join voice">
                <Mic />
                <span className="hidden sm:inline">Join voice</span>
            </button>
        )}
    </div>
);

export default PresenceBar;
