import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { errorMessage } from "@/lib/api";
import { todayISO } from "@/lib/dates";

const useInvalidate = (keys) => {
  const qc = useQueryClient();
  return () => keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
};

const onError = (err) => toast.error(errorMessage(err));

export const useAuthConfig = () => useQuery({ queryKey: ["auth-config"], queryFn: async () => (await api.get("/auth/config")).data, staleTime: Infinity });

// ---- Settings ----
export const useSettings = () => useQuery({ queryKey: ["settings"], queryFn: async () => (await api.get("/settings")).data });
export const useUpdateSettings = () => {
  const inv = useInvalidate(["settings"]);
  return useMutation({ mutationFn: async (data) => (await api.put("/settings", data)).data, onSuccess: inv, onError });
};

// ---- Subjects ----
export const useSubjects = () => useQuery({ queryKey: ["subjects"], queryFn: async () => (await api.get("/subjects")).data });
export const useSubjectsWeek = (weekStart) => useQuery({ queryKey: ["subjects-week", weekStart], queryFn: async () => (await api.get(`/subjects/week/${weekStart}`)).data });
export const useSubjectMutations = () => {
  const inv = useInvalidate(["subjects", "subjects-week", "events-range", "todos"]);
  return {
    create: useMutation({ mutationFn: async (data) => (await api.post("/subjects", data)).data, onSuccess: inv, onError }),
    update: useMutation({ mutationFn: async ({ id, ...data }) => (await api.patch(`/subjects/${id}`, data)).data, onSuccess: inv, onError }),
    remove: useMutation({ mutationFn: async (id) => (await api.delete(`/subjects/${id}`)).data, onSuccess: inv, onError }),
  };
};
export const useUpdateSubjectWeek = (weekStart) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ subjectId, ...data }) => (await api.put(`/subjects/${subjectId}/week/${weekStart}`, data)).data,
    onMutate: async ({ subjectId, ...data }) => {
      await qc.cancelQueries({ queryKey: ["subjects-week", weekStart] });
      const prev = qc.getQueryData(["subjects-week", weekStart]);
      qc.setQueryData(["subjects-week", weekStart], (old) => old?.map((s) => (s.id === subjectId ? { ...s, week: { ...s.week, ...data } } : s)));
      return { prev };
    },
    onError: (err, _v, ctx) => { qc.setQueryData(["subjects-week", weekStart], ctx?.prev); onError(err); },
    onSettled: () => qc.invalidateQueries({ queryKey: ["subjects-week", weekStart] }),
  });
};

// ---- Events ----
export const useEvents = () => useQuery({ queryKey: ["events"], queryFn: async () => (await api.get("/events")).data });
export const useOccurrences = (start, end) => useQuery({ queryKey: ["events-range", start, end], queryFn: async () => (await api.get("/events/range", { params: { start, end } })).data, enabled: !!start && !!end });
export const useEventMutations = () => {
  const inv = useInvalidate(["events", "events-range"]);
  return {
    create: useMutation({ mutationFn: async (data) => (await api.post("/events", data)).data, onSuccess: inv, onError }),
    update: useMutation({ mutationFn: async ({ id, ...data }) => (await api.patch(`/events/${id}`, data)).data, onSuccess: inv, onError }),
    remove: useMutation({ mutationFn: async (id) => (await api.delete(`/events/${id}`)).data, onSuccess: inv, onError }),
    override: useMutation({ mutationFn: async ({ id, date, ...data }) => (await api.put(`/events/${id}/override/${date}`, data)).data, onSuccess: inv, onError }),
    clearOverride: useMutation({ mutationFn: async ({ id, date }) => (await api.delete(`/events/${id}/override/${date}`)).data, onSuccess: inv, onError }),
  };
};

// ---- Todos ----
export const useTodos = (start, end) => useQuery({
  queryKey: ["todos", start, end],
  queryFn: async () => (await api.get("/todos", { params: { start, end, today: todayISO() } })).data,
  enabled: !!start && !!end,
});
export const useTodoMutations = () => {
  const qc = useQueryClient();
  const inv = () => qc.invalidateQueries({ queryKey: ["todos"] });
  const patchCache = (id, patch) => {
    qc.setQueriesData({ queryKey: ["todos"] }, (old) => {
      if (!old) return old;
      const map = (list) => list.map((t) => (t.id === id ? { ...t, ...patch } : t));
      return { items: map(old.items), inbox: map(old.inbox), dailies: map(old.dailies) };
    });
  };
  return {
    create: useMutation({ mutationFn: async (data) => (await api.post("/todos", data)).data, onSuccess: inv, onError }),
    update: useMutation({
      mutationFn: async ({ id, ...data }) => (await api.patch(`/todos/${id}`, data)).data,
      onMutate: ({ id, ...data }) => { if ("done" in data) patchCache(id, { done: data.done }); },
      onSuccess: inv, onError: (e) => { inv(); onError(e); },
    }),
    toggleDaily: useMutation({ mutationFn: async ({ id, date }) => (await api.post(`/todos/${id}/toggle-daily/${date}`)).data, onSuccess: inv, onError }),
    remove: useMutation({ mutationFn: async (id) => (await api.delete(`/todos/${id}`)).data, onSuccess: inv, onError }),
  };
};

// ---- Planner ----
export const useDayNotes = (start, end) => useQuery({ queryKey: ["planner", start, end], queryFn: async () => (await api.get("/planner", { params: { start, end } })).data });
export const useSetDayNote = () => {
  const inv = useInvalidate(["planner"]);
  return useMutation({ mutationFn: async ({ date, text }) => (await api.put(`/planner/${date}`, { text })).data, onSuccess: inv, onError });
};
