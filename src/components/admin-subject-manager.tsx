"use client";

import { z } from "zod";
import { useState } from "react";

const subjectSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  position: z.number(),
  semester: z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
    isConfigured: z.boolean(),
  }),
});
const subjectsResponseSchema = z.object({ subjects: z.array(subjectSchema) });
const subjectResponseSchema = z.object({ subject: subjectSchema });
const errorResponseSchema = z.object({ error: z.string() });
const successResponseSchema = z.object({ success: z.literal(true) });

type ManagedSubject = z.infer<typeof subjectSchema>;
type SemesterOption = { id: string; code: string; name: string; isConfigured: boolean };
type SubjectForm = {
  name: string;
  slug: string;
  semesterId: string;
  description: string;
  position: string;
};

async function parseResponse<TSchema extends z.ZodType>(
  response: Response,
  schema: TSchema,
): Promise<z.output<TSchema>> {
  const payload: unknown = await response.json();
  if (!response.ok) {
    const error = errorResponseSchema.safeParse(payload);
    throw new Error(error.success ? error.data.error : `Request failed (${response.status}).`);
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new Error("The server returned an invalid response.");
  return parsed.data;
}

export function AdminSubjectManager({
  initialSubjects,
  semesters,
}: {
  initialSubjects: ManagedSubject[];
  semesters: SemesterOption[];
}) {
  const [subjects, setSubjects] = useState(initialSubjects);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [form, setForm] = useState<SubjectForm>({
    name: "",
    slug: "",
    semesterId: semesters[0]?.id ?? "",
    description: "",
    position: "0",
  });

  function updateField(field: keyof SubjectForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function startEditing(subject: ManagedSubject) {
    setEditingId(subject.id);
    setForm({
      name: subject.name,
      slug: subject.slug,
      semesterId: subject.semester.id,
      description: subject.description ?? "",
      position: String(subject.position),
    });
    setErrorMessage("");
    setSuccessMessage("");
  }

  function resetForm() {
    setEditingId(null);
    setForm({
      name: "",
      slug: "",
      semesterId: semesters[0]?.id ?? "",
      description: "",
      position: "0",
    });
  }

  async function refreshSubjects() {
    const response = await fetch("/api/admin/subjects", { cache: "no-store" });
    const result = await parseResponse(response, subjectsResponseSchema);
    setSubjects(result.subjects);
  }

  async function saveSubject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setSuccessMessage("");

    const payload = {
      name: form.name,
      slug: form.slug,
      semesterId: form.semesterId,
      description: form.description,
      position: Number(form.position),
    };

    try {
      const response = await fetch(
        editingId ? `/api/admin/subjects/${editingId}` : "/api/admin/subjects",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      await parseResponse(response, subjectResponseSchema);
      await refreshSubjects();
      setSuccessMessage(editingId ? "Subject updated." : "Subject created.");
      resetForm();
    } catch (error) {
      console.error("Unable to save subject.", error);
      setErrorMessage(error instanceof Error ? error.message : "Unable to save subject.");
    } finally {
      setPending(false);
    }
  }

  async function deleteSubject(subject: ManagedSubject) {
    if (!window.confirm(`Delete “${subject.name}” and its associated course content?`)) return;
    setPending(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch(`/api/admin/subjects/${subject.id}`, { method: "DELETE" });
      await parseResponse(response, successResponseSchema);
      await refreshSubjects();
      if (editingId === subject.id) resetForm();
      setSuccessMessage("Subject deleted.");
    } catch (error) {
      console.error("Unable to delete subject.", error);
      setErrorMessage(error instanceof Error ? error.message : "Unable to delete subject.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">ADMINISTRATION</span>
        <h1>Admin dashboard</h1>
        <p>Manage the subject catalog and keep official curriculum details accurate.</p>
      </section>

      <section className="admin-grid">
        <div className="surface-card admin-form-card">
          <div className="card-heading">
            <div>
              <span className="eyebrow">SUBJECT CATALOG</span>
              <h2>{editingId ? "Edit subject" : "Add a subject"}</h2>
            </div>
          </div>
          <form className="admin-form" onSubmit={saveSubject}>
            <label>
              <span>Subject name</span>
              <input
                maxLength={120}
                onChange={(event) => updateField("name", event.target.value)}
                required
                value={form.name}
              />
            </label>
            <label>
              <span>URL slug</span>
              <input
                maxLength={140}
                onChange={(event) => updateField("slug", event.target.value)}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                required
                value={form.slug}
              />
            </label>
            <label>
              <span>Semester</span>
              <select
                onChange={(event) => updateField("semesterId", event.target.value)}
                required
                value={form.semesterId}
              >
                {semesters.map((semester) => (
                  <option key={semester.id} value={semester.id}>
                    {semester.name}{semester.isConfigured ? "" : " · configurable"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Display order</span>
              <input
                max={1000}
                min={0}
                onChange={(event) => updateField("position", event.target.value)}
                required
                type="number"
                value={form.position}
              />
            </label>
            <label>
              <span>Description <small>(optional)</small></span>
              <textarea
                maxLength={2000}
                onChange={(event) => updateField("description", event.target.value)}
                rows={3}
                value={form.description}
              />
            </label>
            {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
            {successMessage && <p className="form-success" role="status">{successMessage}</p>}
            <div className="admin-form-actions">
              <button className="primary-button" disabled={pending || semesters.length === 0} type="submit">
                {pending ? "Saving…" : editingId ? "Save changes" : "Add subject"}
              </button>
              {editingId && (
                <button className="secondary-button" disabled={pending} onClick={resetForm} type="button">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <section className="surface-card admin-list-card">
          <div className="card-heading">
            <div><span className="eyebrow">DATABASE CONTENT</span><h2>Subjects</h2></div>
            <span className="content-count">{subjects.length}</span>
          </div>
          {subjects.length === 0 ? (
            <div className="admin-empty">No subjects have been added to the database.</div>
          ) : (
            <div className="admin-subject-list">
              {subjects.map((subject) => (
                <article className="admin-subject-row" key={subject.id}>
                  <div className="admin-subject-copy">
                    <strong>{subject.name}</strong>
                    <span>{subject.semester.name} · {subject.slug}</span>
                  </div>
                  <div className="admin-row-actions">
                    <button
                      className="text-button"
                      disabled={pending}
                      onClick={() => startEditing(subject)}
                      type="button"
                    >
                      Edit
                    </button>
                    <button
                      className="text-button danger-text"
                      disabled={pending}
                      onClick={() => deleteSubject(subject)}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </div>
  );
}
