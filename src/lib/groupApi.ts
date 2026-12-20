import { getIdToken } from './firebase';
import type { GroupActivityItem, GroupInfo, GroupMemberInfo } from '../types';

async function authedFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = await getIdToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    ...(options.headers as Record<string, string> | undefined),
  };
  const resp = await fetch(url, { ...options, headers });
  const data = (await resp.json().catch(() => ({}))) as T & { error?: string };
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data;
}

export async function createGroupSecureApi(payload: {
  groupName: string;
  description: string;
  adminName: string;
  password: string;
  confirmPassword: string;
}): Promise<{ group: GroupInfo }> {
  const res = await authedFetch<{ group: Omit<GroupInfo, 'myRole'> }>('/api/groups/create', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return { group: { ...res.group, myRole: 'admin' } };
}

export async function joinGroupSecureApi(payload: {
  groupId: string;
  password: string;
}): Promise<{ group: GroupInfo }> {
  const res = await authedFetch<{ group: Omit<GroupInfo, 'myRole'> }>('/api/groups/join', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return { group: { ...res.group, myRole: 'member' } };
}

export async function fetchMyGroupsApi(): Promise<GroupInfo[]> {
  const res = await authedFetch<{ groups: GroupInfo[] }>('/api/groups/mine');
  return res.groups || [];
}

export async function fetchGroupMembersApi(
  groupId: string
): Promise<{ members: GroupMemberInfo[]; isAdmin: boolean }> {
  return authedFetch<{ members: GroupMemberInfo[]; isAdmin: boolean }>(
    `/api/groups/${encodeURIComponent(groupId)}/members`
  );
}

export async function rotateGroupPasswordApi(
  groupId: string,
  newPassword: string,
  confirmPassword: string
): Promise<void> {
  await authedFetch(`/api/groups/${encodeURIComponent(groupId)}/rotate-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword, confirmPassword }),
  });
}

export async function removeOrLeaveGroupMemberApi(
  groupId: string,
  targetUid: string
): Promise<{ memberCount: number }> {
  return authedFetch<{ memberCount: number }>(
    `/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(targetUid)}`,
    { method: 'DELETE' }
  );
}

export async function fetchGroupActivityApi(groupId: string): Promise<GroupActivityItem[]> {
  const res = await authedFetch<{ activity: GroupActivityItem[] }>(
    `/api/groups/${encodeURIComponent(groupId)}/activity`
  );
  return res.activity || [];
}

export async function logGroupActivityApi(
  groupId: string,
  action: string,
  summary: string
): Promise<void> {
  await authedFetch(`/api/groups/${encodeURIComponent(groupId)}/activity`, {
    method: 'POST',
    body: JSON.stringify({ action, summary }),
  });
}
