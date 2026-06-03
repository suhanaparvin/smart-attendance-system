import type { User, AttendanceRecord } from "./storage";

const API_BASE = (import.meta as any).env.VITE_API_BASE_URL || "";

function getUrl(path: string) {
  return `${API_BASE}${path}`;
}

async function handleResponse(response: Response) {
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Invalid JSON response: ${text}`);
  }

  if (!response.ok) {
    const err = new Error(data?.message || response.statusText || "API request failed");
    (err as any).status = response.status;
    throw err;
  }

  return data;
}

export const isDbEnabled = Boolean(API_BASE); // enabled only when API base URL provided

export async function getUsersRemote(): Promise<User[]> {
  if (!isDbEnabled) return [];
  try {
    const response = await fetch(getUrl("/api/users"));
    return (await handleResponse(response)) as User[];
  } catch (error) {
    console.warn("DB getUsersRemote failed", error);
    return [];
  }
}

export async function getAttendanceRemote(): Promise<AttendanceRecord[]> {
  if (!isDbEnabled) return [];
  try {
    const response = await fetch(getUrl("/api/attendance"));
    return (await handleResponse(response)) as AttendanceRecord[];
  } catch (error) {
    console.warn("DB getAttendanceRemote failed", error);
    return [];
  }
}

export async function upsertUserRemote(user: User): Promise<User | null> {
  if (!isDbEnabled) return null;
  try {
    const response = await fetch(getUrl("/api/users"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });
    return (await handleResponse(response)) as User;
  } catch (error) {
    console.warn("DB upsertUserRemote failed", error);
    return null;
  }
}

export async function insertAttendanceRemote(
  record: AttendanceRecord
): Promise<AttendanceRecord | null> {
  if (!isDbEnabled) return null;
  try {
    const response = await fetch(getUrl("/api/attendance"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    });
    return (await handleResponse(response)) as AttendanceRecord;
  } catch (error) {
    console.warn("DB insertAttendanceRemote failed", error);
    return null;
  }
}

export async function deleteUserRemote(userId: string): Promise<void> {
  if (!isDbEnabled) return;
  try {
    await fetch(getUrl(`/api/users/${encodeURIComponent(userId)}`), {
      method: "DELETE",
    });
  } catch (error) {
    console.warn("DB deleteUserRemote failed", error);
  }
}

export async function deleteAttendanceRemote(recordId: string): Promise<void> {
  if (!isDbEnabled) return;
  try {
    await fetch(getUrl(`/api/attendance/${encodeURIComponent(recordId)}`), {
      method: "DELETE",
    });
  } catch (error) {
    console.warn("DB deleteAttendanceRemote failed", error);
  }
}
