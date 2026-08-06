import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import {
  deleteNote,
  fetchActivity,
  fetchNotes,
  fetchProfile,
  fetchRecordings,
  fetchSessions,
  fetchSolved,
  recordSolved,
  saveNote,
  saveRecording,
  saveSession,
  updateProfile,
  uploadAvatar,
  type Profile,
} from "@/lib/userData";
import type { VoiceFeedback } from "@/lib/interview.functions";

export function useUserData() {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const qc = useQueryClient();

  const enabled = Boolean(uid);

  const profile = useQuery({
    queryKey: ["profile", uid],
    queryFn: () => fetchProfile(uid!),
    enabled,
  });
  const solved = useQuery({ queryKey: ["solved", uid], queryFn: fetchSolved, enabled });
  const notes = useQuery({ queryKey: ["notes", uid], queryFn: fetchNotes, enabled });
  const recordings = useQuery({ queryKey: ["recordings", uid], queryFn: fetchRecordings, enabled });
  const activity = useQuery({ queryKey: ["activity", uid], queryFn: fetchActivity, enabled });
  const sessions = useQuery({ queryKey: ["sessions", uid], queryFn: fetchSessions, enabled });

  const invalidate = () => {
    ["profile", "solved", "notes", "recordings", "activity", "sessions"].forEach((key) =>
      qc.invalidateQueries({ queryKey: [key, uid] }),
    );
  };


  const solveMutation = useMutation({
    mutationFn: (input: { questionId: string; title: string; difficulty: string }) =>
      recordSolved(input),
    onSuccess: invalidate,
  });

  const noteMutation = useMutation({
    mutationFn: (input: { questionId: string; title: string; content: string }) =>
      saveNote(uid!, input.questionId, input.title, input.content),
    onSuccess: invalidate,
  });

  const recordingMutation = useMutation({
    mutationFn: (input: { questionId: string; title: string; feedback: VoiceFeedback }) =>
      saveRecording(uid!, input.questionId, input.title, input.feedback),
    onSuccess: invalidate,
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (questionId: string) => deleteNote(questionId),
    onSuccess: invalidate,
  });

  const profileMutation = useMutation({
    mutationFn: (patch: Partial<Profile>) => updateProfile(uid!, patch),
    onSuccess: invalidate,
  });

  const avatarMutation = useMutation({
    mutationFn: async (file: File) => {
      const url = await uploadAvatar(uid!, file);
      await updateProfile(uid!, { photo_url: url });
    },
    onSuccess: invalidate,
  });

  const sessionMutation = useMutation({
    mutationFn: (input: Parameters<typeof saveSession>[1]) => saveSession(uid!, input),
    onSuccess: invalidate,
  });

  return {
    signedIn: enabled,
    profile: profile.data ?? null,
    solved: solved.data ?? [],
    notes: notes.data ?? [],
    recordings: recordings.data ?? [],
    activity: activity.data ?? [],
    sessions: sessions.data ?? [],
    saveSolve: solveMutation.mutate,
    saveNote: noteMutation.mutate,
    saveRecording: recordingMutation.mutate,
    saveSession: sessionMutation.mutate,
    deleteNote: deleteNoteMutation.mutate,

    updateProfile: profileMutation.mutateAsync,
    savingProfile: profileMutation.isPending,
    uploadAvatar: avatarMutation.mutateAsync,
    uploadingAvatar: avatarMutation.isPending,
  };
}
