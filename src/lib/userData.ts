import { supabase } from "@/integrations/supabase/client";
import type { VoiceFeedback } from "@/lib/interview.functions";

export interface Profile {
  id: string;
  name: string | null;
  email: string | null;
  photo_url: string | null;
  username: string | null;
  bio: string | null;
  daily_goal: number;
  current_streak: number;
  longest_streak: number;
  last_solved_date: string | null;
  total_solved: number;
  last_login: string | null;
  created_at: string;
}

export interface ActivityRow {
  id: string;
  kind: string;
  label: string;
  detail: string | null;
  created_at: string;
}

export interface SolvedRow {
  question_id: string;
  title: string | null;
  difficulty: string | null;
  solved_at: string;
}

export interface RecordingRow {
  id: string;
  question_id: string;
  question_title: string | null;
  transcript: string | null;
  verdict: string | null;
  overall: number | null;
  correctness: number | null;
  technical: number | null;
  communication: number | null;
  created_at: string;
}

export interface NoteRow {
  question_id: string;
  title: string | null;
  content: string;
  updated_at: string;
}

export interface SessionRow {
  id: string;
  question_id: string;
  question_title: string | null;
  difficulty: string | null;
  language: string | null;
  time_seconds: number;
  ai_score: number | null;
  has_recording: boolean;
  result: string | null;
  created_at: string;
}

const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

/** Streak resets to 0 the moment a full day is missed, even before the next solve. */
export function effectiveStreak(profile: Profile | null | undefined) {
  if (!profile?.last_solved_date) return 0;
  if (profile.last_solved_date === today() || profile.last_solved_date === yesterday()) {
    return profile.current_streak;
  }
  return 0;
}

export async function fetchProfile(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function fetchSolved() {
  const { data, error } = await supabase
    .from("solved_questions")
    .select("question_id, title, difficulty, solved_at")
    .order("solved_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as SolvedRow[];
}

export async function fetchNotes() {
  const { data, error } = await supabase
    .from("notes")
    .select("question_id, title, content, updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as NoteRow[];
}

export async function fetchRecordings() {
  const { data, error } = await supabase
    .from("recordings")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as RecordingRow[];
}

export async function fetchActivity() {
  const { data, error } = await supabase
    .from("activity")
    .select("id, kind, label, detail, created_at")
    .order("created_at", { ascending: false })
    .limit(12);
  if (error) throw error;
  return (data ?? []) as ActivityRow[];
}

export async function recordSolved(input: {
  questionId: string;
  title: string;
  difficulty: string;
}) {
  const { error } = await supabase.rpc("record_solved_question", {
    _question_id: input.questionId,
    _title: input.title,
    _difficulty: input.difficulty,
  });
  if (error) throw error;
}

export async function saveNote(userId: string, questionId: string, title: string, content: string) {
  const { error } = await supabase
    .from("notes")
    .upsert(
      { user_id: userId, question_id: questionId, title, content },
      { onConflict: "user_id,question_id" },
    );
  if (error) throw error;
}

export async function saveRecording(
  userId: string,
  questionId: string,
  questionTitle: string,
  feedback: VoiceFeedback,
) {
  const { error } = await supabase.from("recordings").insert({
    user_id: userId,
    question_id: questionId,
    question_title: questionTitle,
    transcript: feedback.transcript,
    verdict: feedback.verdict,
    overall: feedback.overall,
    correctness: feedback.correctness,
    technical: feedback.technical,
    communication: feedback.communication,
    strengths: feedback.strengths,
    improvements: feedback.improvements,
  });
  if (error) throw error;
  await supabase.from("activity").insert({
    user_id: userId,
    kind: "recording",
    label: questionTitle,
    detail: `Voice review scored ${feedback.overall.toFixed(1)}/10`,
  });
}

export async function updateProfile(
  userId: string,
  patch: Partial<Pick<Profile, "name" | "username" | "bio" | "daily_goal" | "photo_url">>,
) {
  const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
  if (error) throw error;
}

/** Uploads to the private avatars bucket and returns a long-lived signed URL. */
export async function uploadAvatar(userId: string, file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `${userId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw error;
  const { data, error: signError } = await supabase.storage
    .from("avatars")
    .createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
  if (signError) throw signError;
  return data.signedUrl;
}

export async function deleteNote(questionId: string) {
  const { error } = await supabase.from("notes").delete().eq("question_id", questionId);
  if (error) throw error;
}

export async function fetchSessions() {
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as SessionRow[];
}

export async function saveSession(
  userId: string,
  input: {
    questionId: string;
    questionTitle: string;
    difficulty: string;
    language: string;
    timeSeconds: number;
    aiScore: number | null;
    hasRecording: boolean;
    result: string;
  },
) {
  const { error } = await supabase.from("sessions").insert({
    user_id: userId,
    question_id: input.questionId,
    question_title: input.questionTitle,
    difficulty: input.difficulty,
    language: input.language,
    time_seconds: input.timeSeconds,
    ai_score: input.aiScore,
    has_recording: input.hasRecording,
    result: input.result,
  });
  if (error) throw error;
}
