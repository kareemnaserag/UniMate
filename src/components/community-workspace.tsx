"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

const postSchema = z.object({
  id: z.string(),
  type: z.enum(["DISCUSSION", "QUESTION", "RESOURCE"]),
  title: z.string().nullable(),
  body: z.string(),
  resourceUrl: z.string().nullable(),
  solved: z.boolean(),
  author: z.object({ id: z.string(), name: z.string() }),
  subject: z.object({ id: z.string(), name: z.string() }).nullable(),
  liked: z.boolean(),
  likeCount: z.number(),
  commentCount: z.number(),
  createdAt: z.string(),
});

export function CommunityWorkspace() {
  const router = useRouter();
  const [posts, setPosts] = useState<z.infer<typeof postSchema>[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"DISCUSSION" | "QUESTION" | "RESOURCE">("QUESTION");
  const [errorMessage, setErrorMessage] = useState("");

  async function load() {
    try {
      const response = await fetch("/api/community/posts", { cache: "no-store" });
      const payload: unknown = await response.json();
      const parsed = z.object({ posts: z.array(postSchema) }).safeParse(payload);
      if (parsed.success) setPosts(parsed.data.posts);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/community/posts", { cache: "no-store" }).then(async (response) => {
      const payload: unknown = await response.json();
      const parsed = z.object({ posts: z.array(postSchema) }).safeParse(payload);
      if (active && parsed.success) setPosts(parsed.data.posts);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">تعلموا معًا</span>
        <h1>مجتمع الطلاب</h1>
        <p>أسئلة ومناقشات أكاديمية ومشاركة موارد حقيقية.</p>
      </section>

      <section className="surface-card planner-card">
        <form className="admin-form" onSubmit={async (event) => {
          event.preventDefault();
          setErrorMessage("");
          try {
            const response = await fetch("/api/community/posts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ type, title: title || null, body }),
            });
            if (response.status === 401) {
              router.push("/login");
              return;
            }
            if (!response.ok) throw new Error("تعذر نشر المناقشة.");
            setTitle("");
            setBody("");
            await load();
          } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : "تعذر نشر المناقشة.");
          }
        }}>
          <div className="planner-form-grid">
            <label><span>النوع</span><select value={type} onChange={(event) => setType(event.target.value as typeof type)}><option value="QUESTION">سؤال</option><option value="DISCUSSION">مناقشة</option><option value="RESOURCE">مورد</option></select></label>
            <label><span>العنوان</span><input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} /></label>
          </div>
          <label><span>المحتوى</span><textarea className="community-textarea" value={body} onChange={(event) => setBody(event.target.value)} maxLength={10000} required /></label>
          {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
          <button className="primary-button" type="submit">نشر</button>
        </form>
      </section>

      {loading ? (
        <section className="surface-card section-empty-card">جارٍ تحميل المناقشات…</section>
      ) : posts.length === 0 ? (
        <section className="surface-card section-empty-card"><h2>لا توجد مناقشات بعد</h2><p>كن أول من يطرح سؤالًا أكاديميًا.</p></section>
      ) : (
        <section className="community-feed">
          {posts.map((post) => (
            <article className="surface-card community-post" key={post.id}>
              <div className="community-post-meta">
                <span>{post.type === "QUESTION" ? "سؤال" : post.type === "RESOURCE" ? "مورد" : "مناقشة"}</span>
                {post.solved && <strong>تم الحل</strong>}
              </div>
              {post.title && <h2>{post.title}</h2>}
              <p>{post.body}</p>
              <div className="community-post-footer">
                <span>{post.author.name} · {new Date(post.createdAt).toLocaleString("ar-EG")}</span>
                <button
                  className="text-button"
                  onClick={async () => {
                    await fetch(`/api/community/posts/${post.id}/like`, { method: post.liked ? "DELETE" : "PUT" });
                    await load();
                  }}
                  type="button"
                >
                  {post.liked ? "تم الإعجاب" : "إعجاب"} · {post.likeCount}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
