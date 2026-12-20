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
          <h1 className="text-2xl font-bold text-[#111D18] dark:text-[#ECF3EF]">{t.myGroups}</h1>
          <p className="mt-1 text-sm text-[#546A5F] dark:text-[#92A89C]">
            {isBn
              ? 'আপনার তৈরি বা যুক্ত হওয়া সব গ্রুপ এখানে দেখাবে।'
              : 'Manage groups you administer or participate in as a member.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh groups"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-white dark:bg-[#101C17] flex items-center justify-center text-[#111D18] dark:text-[#ECF3EF] cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onJoinGroup}
            className="min-h-[44px] px-4 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-white dark:bg-[#101C17] text-sm font-medium text-[#111D18] dark:text-[#ECF3EF] inline-flex items-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {t.joinGroup}
          </button>
          <button
            type="button"
            onClick={onCreateGroup}
            className="min-h-[44px] px-5 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            {t.createGroup}
          </button>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] px-6 py-14 text-center">
          <Users className="w-10 h-10 text-[#6B8075] mx-auto mb-3" />
          <p className="text-base font-semibold text-[#111D18] dark:text-[#ECF3EF]">
            {isBn ? 'এখনো কোনো গ্রুপে যুক্ত হননি' : 'No groups yet'}
          </p>
          <p className="mt-1.5 text-sm text-[#546A5F] dark:text-[#92A89C] max-w-md mx-auto">
            {isBn
              ? 'ব্যক্তিগত হিসাব কোনো গ্রুপ ছাড়াই ব্যবহার করা যাবে। চাইলে নতুন গ্রুপ তৈরি করুন অথবা আইডি ও পাসওয়ার্ড দিয়ে যুক্ত হন।'
              : 'Personal accounting always works independently. Create a new group or join an existing one anytime.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onCreateGroup}
              className="min-h-[44px] px-5 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold cursor-pointer"
            >
              {t.createGroup}
            </button>
            <button
              type="button"
              onClick={onJoinGroup}
              className="min-h-[44px] px-5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] text-sm font-medium text-[#111D18] dark:text-[#ECF3EF] cursor-pointer"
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
              className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] hover:border-[#0B5E42] dark:hover:border-[#10B981] p-5 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-lg font-semibold text-[#111D18] dark:text-[#ECF3EF] truncate">
                  {g.groupName}
                </p>
                {g.description && (
                  <p className="mt-0.5 text-sm text-[#546A5F] dark:text-[#92A89C] truncate">
                    {g.description}
                  </p>
                )}
                <p className="mt-2 text-xs text-[#6B8075] dark:text-[#869E92] font-mono">
                  {g.groupId} · {g.myRole === 'admin' ? t.admin : t.member} · {g.memberCount}{' '}
                  {t.members}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-[#6B8075] shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
