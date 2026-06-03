import {
  isDbEnabled,
  getUsersRemote,
  getAttendanceRemote,
  upsertUserRemote,
  insertAttendanceRemote,
  deleteUserRemote,
  deleteAttendanceRemote,
} from "./dbApi";

// Storage utilities for managing data
export interface User {
  id: string;
  name: string;
  email: string;
  department: string;
  faceData: string; // Base64 encoded face data
  faceDescriptor?: number[]; // optional Face API descriptor
  registeredAt: string;
  frameCount: number;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  date: string;
  time: string;
  status: "Present" | "Late" | "Absent";
  emotion: "happy" | "neutral" | "sad";
  confidence?: number; // Model match confidence (percentage 0-100)
  location: {
    lat: number;
    lng: number;
  };
  photo?: string;
}

// Safe JSON parse helper
function parseLocalData<T>(key: string): T[] {
  const raw = localStorage.getItem(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as T[];
    }
    return [];
  } catch (error) {
    console.warn(`Invalid localStorage data for ${key}, resetting`, error);
    localStorage.removeItem(key);
    return [];
  }
}

// Normalizers for remote data compatibility
function normalizeUser(user: any): User {
  return {
    id: String(user.id || Date.now()),
    name: String(user.name || ""),
    email: String(user.email || ""),
    department: String(user.department || ""),
    faceData: String(user.faceData || ""),
    faceDescriptor: Array.isArray(user.faceDescriptor)
      ? user.faceDescriptor.map((x: any) => Number(x))
      : [],
    registeredAt: String(user.registeredAt || new Date().toISOString()),
    frameCount: Number(user.frameCount || 0),
  };
}

function normalizeAttendance(record: any): AttendanceRecord {
  return {
    id: String(record.id || Date.now()),
    userId: String(record.userId || ""),
    userName: String(record.userName || ""),
    date: String(record.date || new Date().toISOString().split("T")[0]),
    time: String(record.time || new Date().toTimeString().split(" ")[0]),
    status:
      record.status === "Late" || record.status === "Absent"
        ? record.status
        : "Present",
    emotion:
      record.emotion === "happy" || record.emotion === "sad"
        ? record.emotion
        : "neutral",
    confidence:
      record.confidence != null && !Number.isNaN(Number(record.confidence))
        ? Number(record.confidence)
        : undefined,
    location: {
      lat: Number(record.location?.lat || 0),
      lng: Number(record.location?.lng || 0),
    },
    photo: record.photo ? String(record.photo) : undefined,
  };
}

// Get data from localStorage
export function getUsers(): User[] {
  return parseLocalData<User>("users");
}

export function getAttendance(): AttendanceRecord[] {
  return parseLocalData<AttendanceRecord>("attendance");
}

// Save data to localStorage
export function saveUsers(users: User[]): void {
  localStorage.setItem("users", JSON.stringify(users));
}

export function saveAttendance(records: AttendanceRecord[]): void {
  localStorage.setItem("attendance", JSON.stringify(records));
}

// Sync local storage from remote API data
export async function syncFromRemote(): Promise<void> {
  if (!isDbEnabled) return;

  try {
    const [remoteUsers, remoteAttendance] = await Promise.all([
      getUsersRemote(),
      getAttendanceRemote(),
    ]);

    if (remoteUsers && remoteUsers.length > 0) {
      const existingUsers = getUsers();
      const mergedUsers = [
        ...existingUsers,
        ...remoteUsers
          .map(normalizeUser)
          .filter((remote) =>
            !existingUsers.some((local) => local.id === remote.id)
          ),
      ];
      saveUsers(mergedUsers);
    }

    if (remoteAttendance && remoteAttendance.length > 0) {
      const existingAttendance = getAttendance();
      const mergedAttendance = [
        ...existingAttendance,
        ...remoteAttendance
          .map(normalizeAttendance)
          .filter((remote) =>
            !existingAttendance.some((local) => local.id === remote.id)
          ),
      ];
      saveAttendance(mergedAttendance);
    }
  } catch (error) {
    console.warn("Remote sync failed:", error);
  }
}

// Add new user
export function addUser(user: Omit<User, "id" | "registeredAt">): User {
  const users = getUsers();
  const newUser: User = {
    ...user,
    id: Date.now().toString(),
    registeredAt: new Date().toISOString(),
  };
  users.push(newUser);
  saveUsers(users);

  if (isDbEnabled) {
    upsertUserRemote(newUser)
      .then((remoteUser) => {
        if (!remoteUser) {
          console.warn("DB: upsert returned no user");
        } else {
          console.log("DB: user upserted", remoteUser.id);
        }
      })
      .catch((error) => {
        console.warn("DB: failed to upsert user", error);
      });
  } else {
    console.warn("Remote DB is disabled; user saved locally only");
  }

  return newUser;
}

// Add attendance record
export function addAttendanceRecord(
  record: Omit<AttendanceRecord, "id">
): AttendanceRecord {
  const records = getAttendance();
  const newRecord: AttendanceRecord = {
    ...record,
    id: Date.now().toString(),
  };
  records.push(newRecord);
  saveAttendance(records);

  if (isDbEnabled) {
    insertAttendanceRemote(newRecord)
      .then((remoteRecord) => {
        if (!remoteRecord) {
          console.warn("DB: insert returned no record");
        } else {
          console.log("DB: attendance record inserted", remoteRecord.id);
        }
      })
      .catch((error) => {
        console.warn("DB: failed to insert attendance record", error);
      });
  } else {
    console.warn("Remote DB is disabled; attendance saved locally only");
  }

  return newRecord;
}

// Delete user
export function deleteUser(userId: string): void {
  const users = getUsers();
  const filtered = users.filter((u) => u.id !== userId);
  saveUsers(filtered);

  if (isDbEnabled) {
    deleteUserRemote(userId).catch((error) => {
      console.warn("DB deleteUser error", error);
    });
  }
}

// Update user
export function updateUser(userId: string, updates: Partial<User>): void {
  const users = getUsers();
  const index = users.findIndex((u) => u.id === userId);
  if (index !== -1) {
    users[index] = { ...users[index], ...updates };
    saveUsers(users);

    if (isDbEnabled) {
      upsertUserRemote(users[index]).catch((error) => {
        console.warn("DB updateUser error", error);
      });
    }
  }
}

// Delete attendance record
export function deleteAttendanceRecord(recordId: string): void {
  const records = getAttendance();
  const filtered = records.filter((r) => r.id !== recordId);
  saveAttendance(filtered);

  if (isDbEnabled) {
    deleteAttendanceRemote(recordId).catch((error) => {
      console.warn("DB deleteAttendanceRecord error", error);
    });
  }
}

// Update attendance record
export function updateAttendanceRecord(
  recordId: string,
  updates: Partial<AttendanceRecord>
): void {
  const records = getAttendance();
  const index = records.findIndex((r) => r.id === recordId);
  if (index !== -1) {
    records[index] = { ...records[index], ...updates };
    saveAttendance(records);

    if (isDbEnabled) {
      // Direct remote update not provided in API yet; re-insert record to keep remote in sync.
      insertAttendanceRemote(records[index] as any).catch((error) => {
        console.warn("DB updateAttendanceRecord error", error);
      });
    }
  }
}

// Get today's attendance
export function getTodayAttendance(): AttendanceRecord[] {
  const records = getAttendance();
  const today = new Date().toISOString().split("T")[0];
  return records.filter((r) => r.date === today);
}

// Get statistics
export function getStats() {
  const users = getUsers();
  const todayAttendance = getTodayAttendance();

  const present = todayAttendance.filter((r) => r.status === "Present").length;
  const late = todayAttendance.filter((r) => r.status === "Late").length;
  const absent = users.length - todayAttendance.length;
  const averageAccuracy =
    todayAttendance.length > 0
      ? Math.round(
          todayAttendance.reduce((sum, r) => sum + (r.confidence ?? 0), 0) /
            todayAttendance.length
        )
      : 0;

  return {
    totalUsers: users.length,
    present,
    late,
    absent,
    averageAccuracy,
  };
}
