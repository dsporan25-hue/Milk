import React, { useState } from 'react';
import { ArrowLeft, KeyRound, LogOut, Trash2 } from 'lucide-react';
import type { GroupInfo, GroupMemberInfo, LanguageCode } from '../types';
import { getStrings } from '../lib/i18n';
import { removeOrLeaveGroupMemberApi, rotateGroupPasswordApi } from '../lib/groupApi';
import { UserAvatar } from './BrandAvatar';
import { ConfirmDialog } from './ConfirmDialog';

interface GroupMembersViewProps {
  lang: LanguageCode;
  currentUid: string;
  group: GroupInfo;
  members: GroupMemberInfo[];
  onBack: () => void;
  onRefresh: () => void;
  onLeftGroup: () => void;
  notify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function GroupMembersView({
  lang,
  currentUid,
  group,
  members,
  onBack,
  onRefresh,
  onLeftGroup,
  notify,
}: GroupMembersViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';
  const isAdmin = group.adminUid === currentUid;

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<GroupMemberInfo | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const handleRotatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPassword.length < 6) {
      setPwError(isBn ? 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।' : 'Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError(isBn ? 'পাসওয়ার্ড দুটি মেলেনি।' : 'Passwords do not match.');
      return;
    }
    setPwBusy(true);
    try {
      await rotateGroupPasswordApi(group.groupId, newPassword, confirmPassword);
      setNewPassword('');
      setConfirmPassword('');
      notify(isBn ? 'গ্রুপ পাসওয়ার্ড আপডেট হয়েছে।' : 'Group password updated securely.', 'success');
      onRefresh();
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-white dark:bg-[#101C17] flex items-center justify-center text-[#111D18] dark:text-[#ECF3EF] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-[#111D18] dark:text-[#ECF3EF]">
              {t.members} · {group.groupName}
            </h1>
            <p className="text-xs text-[#546A5F] dark:text-[#92A89C] font-mono">
              {group.groupId} · {members.length} {t.members}
            </p>
          </div>
        </div>

        {!isAdmin && (
          <button
            type="button"
            onClick={() => setLeaveOpen(true)}
            className="min-h-[42px] px-4 rounded-xl border border-red-300 dark:border-red-900 text-xs font-medium text-[#B42318] dark:text-[#F87171] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.leaveGroup}
          </button>
        )}
      </div>

      {/* Member List */}
      <div className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] divide-y divide-[#E9EFEA] dark:divide-[#182821]">
        {members.map((m) => (
          <div key={m.membershipId} className="px-5 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <UserAvatar photoUrl={m.photoUrl} name={m.displayName} size={42} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#111D18] dark:text-[#ECF3EF] truncate">
                  {m.displayName}
                  {m.uid === currentUid ? (isBn ? ' (আপনি)' : ' (You)') : ''}
                </p>
                <p className="text-xs text-[#5E7368] dark:text-[#869E92] truncate">
                  {m.role === 'admin' ? t.admin : t.member}
                  {m.email ? ` · ${m.email}` : ''}
                </p>
              </div>
            </div>
            {isAdmin && m.role !== 'admin' && (
              <button
                type="button"
                onClick={() => setRemoveTarget(m)}
                aria-label={`${t.remove} ${m.displayName}`}
                className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-[#B42318] hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.remove}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Admin-only Password Rotation */}
      {isAdmin && (
        <form
          onSubmit={handleRotatePassword}
          className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-[#0B5E42] dark:text-[#34D399]" />
            <h2 className="text-base font-semibold text-[#111D18] dark:text-[#ECF3EF]">
              {t.changePassword}
            </h2>
          </div>
          <p className="text-xs text-[#546A5F] dark:text-[#92A89C]">
            {isBn
              ? 'নতুন পাসওয়ার্ড দিলে আগের পাসওয়ার্ড আর কাজ করবে না। বর্তমান সদস্যরা যুক্ত থাকবেন।'
              : 'Rotating the password immediately invalidates the old password for new joins while keeping current members active.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={isBn ? 'নতুন পাসওয়ার্ড' : 'New password'}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm text-[#111D18] dark:text-[#ECF3EF]"
            />
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t.confirmPassword}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm text-[#111D18] dark:text-[#ECF3EF]"
            />
          </div>
          {pwError && <p className="text-xs text-[#B42318] dark:text-[#F87171]">{pwError}</p>}
          <button
            type="submit"
            disabled={pwBusy}
            className="min-h-[44px] px-5 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {pwBusy ? '...' : t.save}
          </button>
        </form>
      )}

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title={t.remove}
        message={`${isBn ? 'সদস্যকে গ্রুপ থেকে সরাবেন?' : 'Remove member from group?'} (${removeTarget?.displayName || ''})`}
        confirmLabel={t.remove}
        cancelLabel={t.cancel}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={async () => {
          if (!removeTarget) return;
          try {
            await removeOrLeaveGroupMemberApi(group.groupId, removeTarget.uid);
            notify(isBn ? 'সদস্যকে সরানো হয়েছে।' : 'Member removed.', 'success');
            onRefresh();
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Failed to remove member.', 'error');
          } finally {
            setRemoveTarget(null);
          }
        }}
      />

      <ConfirmDialog
        open={leaveOpen}
        title={t.leaveGroup}
        message={isBn ? 'আপনি কি এই গ্রুপ ছেড়ে যেতে চান?' : 'Are you sure you want to leave this group?'}
        confirmLabel={t.leaveGroup}
        cancelLabel={t.cancel}
        onCancel={() => setLeaveOpen(false)}
        onConfirm={async () => {
          try {
            await removeOrLeaveGroupMemberApi(group.groupId, currentUid);
            notify(isBn ? 'আপনি গ্রুপ ছেড়ে গেছেন।' : 'You left the group.', 'info');
            onLeftGroup();
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Failed to leave group.', 'error');
          } finally {
            setLeaveOpen(false);
          }
        }}
      />
    </div>
  );
}
