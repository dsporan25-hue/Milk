import React from 'react';
import { ChevronRight, FolderPlus, LogIn, RefreshCw, Users } from 'lucide-react';
import type { GroupInfo, LanguageCode } from '../types';
import { getStrings } from '../lib/i18n';

interface MyGroupsViewProps {
  lang: LanguageCode;
  groups: GroupInfo[];
  loading: boolean;
  onRefresh: () => void;
  onCreateGroup: () => void;
  onJoinGroup: () => void;
  onOpenGroup: (group: GroupInfo) => void;
}

export function MyGroupsView({
  lang,
  groups,
  loading,
  onRefresh,
  onCreateGroup,
  onJoinGroup,
  onOpenGroup,
}: MyGroupsViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#11182E] dark:text-[#EEF0F7]">
            {t.myGroups}
          </h1>
          <p className="mt-1 text-sm text-[#5C6782] dark:text-[#93A0C2]">
            {isBn
              ? 'আপনার তৈরি বা যুক্ত হওয়া সব গ্রুপ এখানে দেখাবে।'
              : 'Manage groups you administer or participate in as a member.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh groups"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] flex items-center justify-center text-[#11182E] dark:text-[#EEF0F7] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onJoinGroup}
            className="min-h-[44px] px-4 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] text-sm font-medium text-[#11182E] dark:text-[#EEF0F7] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] inline-flex items-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {t.joinGroup}
          </button>
          <button
            type="button"
            onClick={onCreateGroup}
            className="min-h-[44px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            {t.createGroup}
          </button>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] px-6 py-14 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#EEF0F7] dark:bg-[#1A2342] text-[#1B2A59] dark:text-[#818CF8] flex items-center justify-center mx-auto mb-4">
            <Users className="w-6 h-6" />
          </div>
          <p className="font-display text-lg font-bold text-[#11182E] dark:text-[#EEF0F7]">
            {isBn ? 'এখনো কোনো গ্রুপে যুক্ত হননি' : 'No groups yet'}
          </p>
          <p className="mt-1.5 text-sm text-[#5C6782] dark:text-[#93A0C2] max-w-md mx-auto">
            {isBn
              ? 'ব্যক্তিগত হিসাব কোনো গ্রুপ ছাড়াই ব্যবহার করা যাবে। চাইলে নতুন গ্রুপ তৈরি করুন অথবা আইডি ও পাসওয়ার্ড দিয়ে যুক্ত হন।'
              : 'Personal accounting always works independently. Create a new group or join an existing one anytime.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onCreateGroup}
              className="min-h-[44px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold cursor-pointer"
            >
              {t.createGroup}
            </button>
            <button
              type="button"
              onClick={onJoinGroup}
              className="min-h-[44px] px-5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] text-sm font-medium text-[#11182E] dark:text-[#EEF0F7] cursor-pointer"
            >
              {t.joinGroup}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((g) => (
            <button
              key={g.groupId}
              type="button"
              onClick={() => onOpenGroup(g)}
              className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] hover:border-[#1B2A59] dark:hover:border-[#818CF8] p-5 text-left flex items-center gap-4 transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#122142] text-[#EEF0F7] font-display font-bold text-lg flex items-center justify-center shrink-0">
                {(g.groupName.trim()[0] || 'G').toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold text-[#11182E] dark:text-[#EEF0F7] truncate">
                  {g.groupName}
                </p>
                {g.description && (
                  <p className="mt-0.5 text-sm text-[#5C6782] dark:text-[#93A0C2] truncate">
                    {g.description}
                  </p>
                )}
                <p className="mt-1.5 text-xs text-[#5C6782] dark:text-[#93A0C2] font-mono">
                  {g.groupId} · {g.myRole === 'admin' ? t.admin : t.member} · {g.memberCount}{' '}
                  {t.members}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-[#5C6782] dark:text-[#93A0C2] shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
