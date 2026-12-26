import type { Database } from "@qiraathub/database";
import { createClient } from "@/lib/supabase/server";
import type { ReadingDay } from "./reading-stats";

type Enrollment = Database["public"]["Tables"]["learning_plan_enrollments"]["Row"];

/** Reading days for the signed-in user (RLS limits the rows). Newest first, capped to roughly five years. */
export async function getReadingDays(): Promise<ReadingDay[]> {
  const client = await createClient();
  const { data, error } = await client
    .from("reading_days")
    .select("day, ayahs_read, seconds_read")
    .order("day", { ascending: false })
    .limit(1900);
  if (error) throw new Error("Unable to load reading history.");
  return data.map((row) => ({ day: row.day, ayahs: row.ayahs_read, seconds: row.seconds_read }));
}

export async function getEnrollments(): Promise<Enrollment[]> {
  const client = await createClient();
  const { data, error } = await client
    .from("learning_plan_enrollments")
    .select("*")
    .order("started_at", { ascending: false });
  if (error) throw new Error("Unable to load learning plans.");
  return data;
}
