"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

const statusSchema = z.object({
  configured: z.boolean(),
  indexedDocuments: z.number(),
  indexedChunks: z.number(),
});

type Citation = {
  documentId: string;
  title: string;
  sourceLabel: string;
  section: string | null;
  pageLabel: string | null;
};

export function StudyAssistant() {
  const [question, setQuestion] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [citations, setCitations] = useState<Citation[]>([]);
  const [status, setStatus] = useState<z.infer<typeof statusSchema> | null>(null);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      try {
        const response = await fetch("/api/ai/status", { cache: "no-store" });
        const payload: unknown = await response.json();
        const parsed = statusSchema.safeParse(payload);
        if (active && parsed.success) setStatus(parsed.data);
      } catch (error) {
        console.error("Unable to load AI status.", error);
      }
    }
    void loadStatus();
    return () => { active = false; };
  }, []);

  async function ask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setAnswer("");
    setCitations([]);
    try {
      const response = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          subjectId: null,
          conversationId,
        }),
      });
      const payload: unknown = await response.json();
      if (response.status === 401) {
        setErrorMessage("سجّل الدخول لاستخدام المساعد.");
        return;
      }
      const parsed = z.object({
        conversationId: z.string(),
        answer: z.string(),
        citations: z.array(z.object({
          documentId: z.string(),
          title: z.string(),
          sourceLabel: z.string(),
          section: z.string().nullable(),
          pageLabel: z.string().nullable(),
        })),
      }).safeParse(payload);
      if (!parsed.success) throw new Error("استجابة المساعد غير صالحة.");
      setConversationId(parsed.data.conversationId);
      setAnswer(parsed.data.answer);
      setCitations(parsed.data.citations);
      setQuestion("");
    } catch (error) {
      console.error("Unable to ask study assistant.", error);
      setErrorMessage(error instanceof Error ? error.message : "تعذر معالجة السؤال.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">مساعد المحتوى المعتمد</span>
        <h1>المساعد الدراسي</h1>
        <p>يبحث في المقاطع المفهرسة ويعرض المراجع؛ لن يجري فهرسة أو إجابة خارج المادة المعتمدة.</p>
      </section>
      <section className="surface-card ai-status-card">
        <div>
          <span>حالة مزود الذكاء</span>
          <strong>{status?.configured ? "مضبوط" : "غير مضبوط"}</strong>
        </div>
        <div>
          <span>المستندات المفهرسة</span>
          <strong>{status?.indexedDocuments ?? 0}</strong>
        </div>
        <div>
          <span>المقاطع المفهرسة</span>
          <strong>{status?.indexedChunks ?? 0}</strong>
        </div>
      </section>
      <section className="surface-card assistant-card">
        <form className="assistant-form" onSubmit={ask}>
          <label>
            <span>السؤال</span>
            <textarea
              maxLength={3000}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="اسأل سؤالًا عن محاضرة أو مفهوم موجود في المراجع المعتمدة..."
              required
              value={question}
            />
          </label>
          <button className="primary-button" disabled={pending || !question.trim()} type="submit">
            {pending ? "جارٍ البحث والإجابة…" : "اسأل المساعد"}
          </button>
        </form>
        {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
        {answer && (
          <article className="assistant-answer">
            <span className="eyebrow">الإجابة المستندة للمراجع</span>
            <p>{answer}</p>
            {citations.length > 0 && (
              <div className="assistant-citations">
                <strong>المراجع المسترجعة</strong>
                {citations.map((citation, index) => (
                  <div key={`${citation.documentId}-${index}`}>
                    <span>مرجع {index + 1}</span>
                    <strong>{citation.sourceLabel}</strong>
                    {citation.section && <small>{citation.section}</small>}
                    {citation.pageLabel && <small>الصفحة/القسم: {citation.pageLabel}</small>}
                  </div>
                ))}
              </div>
            )}
          </article>
        )}
      </section>
    </div>
  );
}
