import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { User, AttendanceRecord } from "./storage";

const env = (import.meta as any).env || {};
const SUPABASE_URL = env.VITE_SUPABASE_URL || "";
const SUPABASE_KEY = env.VITE_SUPABASE_ANON_KEY || "";

export const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: false },
      })
    : null;

export const isSupabaseEnabled = Boolean(supabase);

export async function getUsersRemote(): Promise<User[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("users")
    .select("id, name, email, department, faceData, faceDescriptor, registeredAt, frameCount");

  if (error) {
    console.warn("Supabase getUsers error", error);
    return [];
  }

  return data ?? [];
}

export async function getAttendanceRemote(): Promise<AttendanceRecord[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("attendance")
    .select(
      "id, userId, userName, date, time, status, emotion, location, photo"
    );

  if (error) {
    console.warn("Supabase getAttendance error", error);
    return [];
  }

  return data ?? [];
}

export async function upsertUserRemote(user: User): Promise<User | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("users")
    .upsert(user, { onConflict: "id" })
    .select();

  if (error) {
    console.warn("Supabase upsertUser error", error);
    return null;
  }

  return data?.[0] ?? null;
}

export async function insertAttendanceRemote(
  attendance: AttendanceRecord
): Promise<AttendanceRecord | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("attendance")
    .insert(attendance)
    .select();

  if (error) {
    console.warn("Supabase insertAttendance error", error);
    return null;
  }

  return data?.[0] ?? null;
}
