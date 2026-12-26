"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

const resourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  type: z.string(),
  topic: z.string().nullable(),
  url: z.string(),
  subject: z.object({ id: z.string(), name: z.string(), slug: z.string() }).nullable(),
  averageRating: z.number().nullable(),
  ratingCount: z.number(),
  userRating: z.number().nullable(),
  favorited: z.boolean(),
});
const responseSchema = z.object({ resources: z.array(resourceSchema) });
type Resource = z.infer<typeof resourceSchema>;

export function ResourceLibrary() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/resources", { cache: "no-store" });
        const payload: unknown = await response.json();
        if (!response.ok) throw new Error("Unable to load resources.");
        const parsed = responseSchema.safeParse(payload);
        if (!parsed.success) throw new Error("Invalid resource response.");
        setResources(parsed.data.resources);
      } catch (error) {
        console.error("Unable to load resources.", error);
        setErrorMessage("Unable to load the resource library.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">CURATED FOR YOU</span>
        <h1>Learning Resources</h1>
        <p>Browse administrator-verified learning links and materials by subject.</p>
      </section>
      {loading ? (
        <section className="surface-card section-empty-card">Loading verified resources…</section>
      ) : errorMessage ? (
        <section className="surface-card section-empty-card">
          <h2>Resources unavailable</h2><p>{errorMessage}</p>
        </section>
      ) : resources.length === 0 ? (
        <section className="surface-card section-empty-card">
          <h2>No verified resources yet</h2>
          <p>Only links reviewed and added by an administrator will be listed here.</p>
        </section>
      ) : (
        <section className="resource-grid">
          {resources.map((resource) => (
            <article className="surface-card resource-card" key={resource.id}>
              <span className="resource-type">{resource.type.replaceAll("_", " ")}</span>
              <h2>{resource.title}</h2>
              {resource.description && <p>{resource.description}</p>}
              <div className="resource-meta">
                <span>{resource.subject?.name || "General"}{resource.topic ? ` · ${resource.topic}` : ""}</span>
                <a href={resource.url} rel="noopener noreferrer" target="_blank">Open resource</a>
              </div>
              <div className="resource-actions">
                <button
                  className="text-button"
                  onClick={async () => {
                    await fetch(`/api/resources/${resource.id}/favorite`, {
                      method: resource.favorited ? "DELETE" : "PUT",
                    });
                    const response = await fetch("/api/resources", { cache: "no-store" });
                    const payload: unknown = await response.json();
                    const parsed = responseSchema.safeParse(payload);
                    if (parsed.success) setResources(parsed.data.resources);
                  }}
                  type="button"
                >
                  {resource.favorited ? "تم الحفظ" : "حفظ المورد"}
                </button>
                <select
                  aria-label={`تقييم ${resource.title}`}
                  defaultValue={resource.userRating?.toString() || ""}
                  onChange={async (event) => {
                    if (!event.target.value) return;
                    await fetch(`/api/resources/${resource.id}/rating`, {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ rating: Number(event.target.value) }),
                    });
                    const response = await fetch("/api/resources", { cache: "no-store" });
                    const payload: unknown = await response.json();
                    const parsed = responseSchema.safeParse(payload);
                    if (parsed.success) setResources(parsed.data.resources);
                  }}
                >
                  <option value="">التقييم</option>
                  {[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} نجوم</option>)}
                </select>
                <span>{resource.averageRating === null ? "لا يوجد تقييم" : `${resource.averageRating} / 5 · ${resource.ratingCount} تقييمًا`}</span>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
