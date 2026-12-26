"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { z } from "zod";

const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  notes: z.string().nullable(),
  scheduledFor: z.string(),
  durationMinutes: z.number(),
  status: z.enum(["PENDING", "COMPLETED"]),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]),
  deadlineAt: z.string().nullable(),
  remindAt: z.string().nullable(),
  subject: z.object({ id: z.string(), name: z.string() }).nullable(),
});
const subjectSchema = z.object({ id: z.string(), name: z.string() });
const tasksResponseSchema = z.object({ tasks: z.array(taskSchema) });
const taskResponseSchema = z.object({ task: taskSchema });
const subjectsResponseSchema = z.object({
  subjects: z.array(subjectSchema),
});
type Task = z.infer<typeof taskSchema>;

export function PlannerWorkspace() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subjects, setSubjects] = useState<z.infer<typeof subjectSchema>[]>([]);
  const [sessionUser, setSessionUser] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("45");
  const [priority, setPriority] = useState("NORMAL");
  const [deadlineAt, setDeadlineAt] = useState("");
  const [remindAt, setRemindAt] = useState("");
  const [availableHours, setAvailableHours] = useState("2");
  const [revisionDays, setRevisionDays] = useState("2");
  const [suggestions, setSuggestions] = useState<Array<{ date: string; subjectName: string; title: string; durationMinutes: number; reason: string }>>([]);

  useEffect(() => {
    let active = true;
    async function loadInEffect() {
      try {
        const meResponse = await fetch("/api/auth/me", { cache: "no-store" });
        const mePayload: unknown = await meResponse.json();
        const parsedMe = z.object({ user: z.object({ id: z.string() }).nullable() }).safeParse(mePayload);
        if (!active) return;
        setSessionUser(parsedMe.success && parsedMe.data.user !== null);

        if (!parsedMe.success || !parsedMe.data.user) return;

        const [tasksResponse, subjectsResponse] = await Promise.all([
          fetch("/api/study-tasks", { cache: "no-store" }),
          fetch("/api/subjects", { cache: "no-store" }),
        ]);

        if (tasksResponse.ok) {
          const taskPayload: unknown = await tasksResponse.json();
          const parsedTasks = tasksResponseSchema.safeParse(taskPayload);
          if (active && parsedTasks.success) setTasks(parsedTasks.data.tasks);
        }

        if (subjectsResponse.ok) {
          const subjectPayload: unknown = await subjectsResponse.json();
          const parsedSubjects = subjectsResponseSchema.safeParse(subjectPayload);
          if (active && parsedSubjects.success) setSubjects(parsedSubjects.data.subjects);
        }
      } catch (error) {
        console.error("Unable to load study tasks.", error);
        if (active) setErrorMessage("Unable to load the planner.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInEffect();
    return () => { active = false; };
  }, []);

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">YOUR ROUTINE</span>
        <h1>Study Planner</h1>
        <p>Plan study sessions around your courses and keep your week in view.</p>
      </section>

      {!loading && !sessionUser && (
        <section className="surface-card auth-required-card">
          <h2>Sign in to create study tasks</h2>
          <p>Your planner is private and can only be changed from your account.</p>
          <Link className="primary-button" href="/login">Sign in</Link>
        </section>
      )}

      {sessionUser && (
        <section className="surface-card planner-card">
          <form
            className="admin-form planner-form"
            onSubmit={async (event) => {
              event.preventDefault();
              setErrorMessage("");
              try {
                const response = await fetch("/api/study-tasks", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    title,
                    subjectId: subjectId || null,
                    scheduledFor: new Date(scheduledFor).toISOString(),
                    durationMinutes: Number(durationMinutes),
                    priority,
                    deadlineAt: deadlineAt ? new Date(deadlineAt).toISOString() : null,
                    remindAt: remindAt ? new Date(remindAt).toISOString() : null,
                  }),
                });
                const payload: unknown = await response.json();
                if (!response.ok) {
                  const error = z.object({ error: z.string() }).safeParse(payload);
                  throw new Error(error.success ? error.data.error : "Unable to add task.");
                }
                const parsed = taskResponseSchema.safeParse(payload);
                if (!parsed.success) throw new Error("Invalid server response.");
                setTasks((current) => [...current, parsed.data.task].sort((a, b) =>
                  a.scheduledFor.localeCompare(b.scheduledFor),
                ));
                setTitle("");
                setSubjectId("");
                setScheduledFor("");
                setDurationMinutes("45");
                setPriority("NORMAL");
                setDeadlineAt("");
                setRemindAt("");
              } catch (error) {
                console.error("Unable to add study task.", error);
                setErrorMessage(error instanceof Error ? error.message : "Unable to add task.");
              }
            }}
          >
            <div className="planner-form-grid">
              <label>
                <span>Task</span>
                <input maxLength={160} onChange={(event) => setTitle(event.target.value)} required value={title} />
              </label>
              <label>
                <span>Subject <small>(optional)</small></span>
                <select onChange={(event) => setSubjectId(event.target.value)} value={subjectId}>
                  <option value="">No subject</option>
                  {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                </select>
              </label>
              <label>
                <span>Date &amp; time</span>
                <input
                  onChange={(event) => setScheduledFor(event.target.value)}
                  required
                  type="datetime-local"
                  value={scheduledFor}
                />
              </label>
              <label>
                <span>Duration</span>
                <select onChange={(event) => setDurationMinutes(event.target.value)} value={durationMinutes}>
                  {[30, 45, 60, 90, 120].map((duration) => (
                    <option key={duration} value={duration}>{duration} minutes</option>
                  ))}
                </select>
              </label>
              <label>
                <span>الأولوية</span>
                <select value={priority} onChange={(event) => setPriority(event.target.value)}>
                  <option value="LOW">منخفضة</option>
                  <option value="NORMAL">عادية</option>
                  <option value="HIGH">عالية</option>
                  <option value="URGENT">عاجلة</option>
                </select>
              </label>
              <label>
                <span>موعد التسليم <small>(اختياري)</small></span>
                <input type="datetime-local" value={deadlineAt} onChange={(event) => setDeadlineAt(event.target.value)} />
              </label>
              <label>
                <span>التذكير <small>(اختياري)</small></span>
                <input type="datetime-local" value={remindAt} onChange={(event) => setRemindAt(event.target.value)} />
              </label>
            </div>
            <button className="primary-button" type="submit">Add study task</button>
          </form>
        </section>
      )}

      {sessionUser && (
        <section className="surface-card planner-card">
          <div className="card-heading">
            <div><span className="eyebrow">جدولة قواعدية</span><h2>اقتراح خطة دراسة</h2></div>
          </div>
          <div className="planner-form-grid smart-plan-grid">
            <label>
              <span>الساعات المتاحة يوميًا</span>
              <input type="number" min="0.5" max="12" step="0.5" value={availableHours} onChange={(event) => setAvailableHours(event.target.value)} />
            </label>
            <label>
              <span>أيام المراجعة قبل الامتحان</span>
              <input type="number" min="0" max="14" value={revisionDays} onChange={(event) => setRevisionDays(event.target.value)} />
            </label>
            <button
              className="primary-button"
              type="button"
              onClick={async () => {
                setErrorMessage("");
                try {
                  const response = await fetch("/api/study-plan/suggest", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      startDate: new Date().toISOString(),
                      availableHoursPerDay: Number(availableHours),
                      revisionDays: Number(revisionDays),
                    }),
                  });
                  const payload: unknown = await response.json();
                  if (!response.ok) throw new Error("تعذر إنشاء الاقتراح.");
                  const parsed = z.object({
                    suggestions: z.array(z.object({
                      date: z.string(),
                      subjectName: z.string(),
                      title: z.string(),
                      durationMinutes: z.number(),
                      reason: z.string(),
                    })),
                  }).safeParse(payload);
                  if (parsed.success) setSuggestions(parsed.data.suggestions);
                } catch (error) {
                  setErrorMessage(error instanceof Error ? error.message : "تعذر إنشاء الاقتراح.");
                }
              }}
            >
              اقتراح جدول
            </button>
          </div>
          {suggestions.length > 0 && (
            <div className="smart-plan-list">
              {suggestions.slice(0, 14).map((suggestion, index) => (
                <article key={`${suggestion.date}-${index}`}>
                  <strong>{new Date(suggestion.date).toLocaleDateString("ar-EG")} · {suggestion.subjectName}</strong>
                  <span>{suggestion.title} · {suggestion.durationMinutes} دقيقة</span>
                  <small>{suggestion.reason}</small>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}

      {sessionUser && (
        <section className="surface-card task-list-card">
          <div className="card-heading">
            <div><span className="eyebrow">TASKS</span><h2>Upcoming study tasks</h2></div>
            <span className="content-count">{tasks.length}</span>
          </div>
          {loading ? (
            <div className="admin-empty">Loading tasks…</div>
          ) : tasks.length === 0 ? (
            <div className="admin-empty">No study tasks yet.</div>
          ) : (
            <div className="task-list">
              {tasks.map((task) => (
                <article className="task-row" key={task.id}>
                  <label className="task-check">
                    <input
                      checked={task.status === "COMPLETED"}
                      onChange={async (event) => {
                        const status = event.target.checked ? "COMPLETED" : "PENDING";
                        try {
                          const response = await fetch(`/api/study-tasks/${task.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ status }),
                          });
                          if (!response.ok) throw new Error("Unable to update task.");
                          setTasks((current) => current.map((item) =>
                            item.id === task.id ? { ...item, status } : item,
                          ));
                        } catch (error) {
                          console.error("Unable to update task.", error);
                          setErrorMessage("Unable to update task.");
                        }
                      }}
                      type="checkbox"
                    />
                    <span />
                  </label>
                  <div className="task-copy">
                    <strong className={task.status === "COMPLETED" ? "task-completed" : ""}>{task.title}</strong>
                    <span>
                      {task.subject?.name ? `${task.subject.name} · ` : ""}
                      {new Date(task.scheduledFor).toLocaleString()} · {task.durationMinutes} min
                    </span>
                  </div>
                  <button
                    className="text-button danger-text"
                    onClick={async () => {
                      try {
                        const response = await fetch(`/api/study-tasks/${task.id}`, { method: "DELETE" });
                        if (!response.ok) throw new Error("Unable to delete task.");
                        setTasks((current) => current.filter((item) => item.id !== task.id));
                      } catch (error) {
                        console.error("Unable to delete task.", error);
                        setErrorMessage("Unable to delete task.");
                      }
                    }}
                    type="button"
                  >
                    Delete
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
