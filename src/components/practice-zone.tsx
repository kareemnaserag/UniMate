"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

const quizSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  timeLimitMinutes: z.number().nullable(),
  randomized: z.boolean(),
  subject: z.object({ id: z.string(), name: z.string(), slug: z.string() }),
  questionCount: z.number(),
});
const attemptSchema = z.object({
  id: z.string(),
  score: z.number(),
  maxScore: z.number(),
  createdAt: z.string(),
  quiz: z.object({
    id: z.string(),
    title: z.string(),
    subject: z.object({ id: z.string(), name: z.string() }),
  }),
});

export function PracticeZone() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<z.infer<typeof quizSchema>[]>([]);
  const [attempts, setAttempts] = useState<z.infer<typeof attemptSchema>[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuizId, setSelectedQuizId] = useState("");
  const [questions, setQuestions] = useState<Array<{
    id: string;
    type: string;
    prompt: string;
    options: unknown;
    difficulty: string;
    points: number;
  }>>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<null | {
    percentage: number;
    score: number;
    maxScore: number;
    results: Array<{ questionId: string; correct: boolean; explanation: string | null; answer: string | null }>;
  }>(null);
  const [errorMessage, setErrorMessage] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [quizResponse, attemptsResponse] = await Promise.all([
        fetch("/api/quizzes", { cache: "no-store" }),
        fetch("/api/quizzes/attempts", { cache: "no-store" }),
      ]);
      const quizPayload: unknown = await quizResponse.json();
      const quizParsed = z.object({ quizzes: z.array(quizSchema) }).safeParse(quizPayload);
      if (quizParsed.success) setQuizzes(quizParsed.data.quizzes);
      if (attemptsResponse.ok) {
        const attemptPayload: unknown = await attemptsResponse.json();
        const attemptParsed = z.object({
          attempts: z.array(attemptSchema),
        }).safeParse(attemptPayload);
        if (attemptParsed.success) setAttempts(attemptParsed.data.attempts);
      }
    } catch (error) {
      console.error("Unable to load practice zone.", error);
      setErrorMessage("تعذر تحميل بنك الأسئلة.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [quizResponse, attemptsResponse] = await Promise.all([
          fetch("/api/quizzes", { cache: "no-store" }),
          fetch("/api/quizzes/attempts", { cache: "no-store" }),
        ]);
        const quizPayload: unknown = await quizResponse.json();
        const quizParsed = z.object({ quizzes: z.array(quizSchema) }).safeParse(quizPayload);
        if (active && quizParsed.success) setQuizzes(quizParsed.data.quizzes);
        if (attemptsResponse.ok) {
          const attemptPayload: unknown = await attemptsResponse.json();
          const attemptParsed = z.object({ attempts: z.array(attemptSchema) }).safeParse(attemptPayload);
          if (active && attemptParsed.success) setAttempts(attemptParsed.data.attempts);
        }
      } catch (error) {
        console.error("Unable to load practice zone.", error);
        if (active) setErrorMessage("تعذر تحميل بنك الأسئلة.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInitial();
    return () => { active = false; };
  }, []);

  async function openQuiz(id: string) {
    setSelectedQuizId(id);
    setResult(null);
    setAnswers({});
    setErrorMessage("");
    try {
      const response = await fetch(`/api/quizzes/${id}`, { cache: "no-store" });
      const payload: unknown = await response.json();
      if (!response.ok) {
        setErrorMessage("تعذر فتح الاختبار.");
        return;
      }
      const parsed = z.object({
        quiz: z.object({
          questions: z.array(z.object({
            id: z.string(),
            type: z.string(),
            prompt: z.string(),
            options: z.unknown(),
            difficulty: z.string(),
            points: z.number(),
          })),
        }),
      }).safeParse(payload);
      if (parsed.success) setQuestions(parsed.data.quiz.questions);
    } catch (error) {
      console.error("Unable to open quiz.", error);
      setErrorMessage("تعذر فتح الاختبار.");
    }
  }

  async function submitQuiz(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedQuizId) return;
    setErrorMessage("");
    try {
      const response = await fetch(`/api/quizzes/${selectedQuizId}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, elapsedSeconds: 0 }),
      });
      const payload: unknown = await response.json();
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) throw new Error("تعذر تصحيح الاختبار.");
      const parsed = z.object({
        attempt: z.object({ percentage: z.number(), score: z.number(), maxScore: z.number() }),
        results: z.array(z.object({
          questionId: z.string(),
          correct: z.boolean(),
          explanation: z.string().nullable(),
          answer: z.string().nullable(),
        })),
      }).safeParse(payload);
      if (parsed.success) {
        setResult({
          percentage: parsed.data.attempt.percentage,
          score: parsed.data.attempt.score,
          maxScore: parsed.data.attempt.maxScore,
          results: parsed.data.results,
        });
        await load();
      }
    } catch (error) {
      console.error("Unable to submit quiz.", error);
      setErrorMessage(error instanceof Error ? error.message : "تعذر تصحيح الاختبار.");
    }
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">تدرب وراجع</span>
        <h1>بنك الأسئلة والاختبارات</h1>
        <p>اختبارات فعلية منشورة من الإدارة، يتم تصحيحها وتسجيل محاولاتك بدون تأثير على الدرجات الرسمية.</p>
      </section>
      {loading ? (
        <section className="surface-card section-empty-card">جارٍ تحميل الاختبارات…</section>
      ) : quizzes.length === 0 ? (
        <section className="surface-card section-empty-card">
          <h2>لا توجد اختبارات منشورة</h2>
          <p>ستظهر الاختبارات والأسئلة بعد اعتمادها ونشرها من لوحة الإدارة.</p>
        </section>
      ) : (
        <div className="admin-grid">
          <aside className="surface-card admin-list-card">
            <div className="card-heading"><div><span className="eyebrow">الاختبارات المنشورة</span><h2>اختر اختبارًا</h2></div></div>
            <div className="admin-subject-list">
              {quizzes.map((quiz) => (
                <button
                  className={selectedQuizId === quiz.id ? "quiz-select-row selected" : "quiz-select-row"}
                  key={quiz.id}
                  onClick={() => openQuiz(quiz.id)}
                  type="button"
                >
                  <strong>{quiz.title}</strong>
                  <span>{quiz.subject.name} · {quiz.questionCount} سؤال</span>
                </button>
              ))}
            </div>
          </aside>
          <section className="surface-card admin-form-card">
            {questions.length === 0 ? (
              <div className="admin-empty">اختر اختبارًا لبدء المراجعة.</div>
            ) : (
              <form className="admin-form" onSubmit={submitQuiz}>
                {questions.map((question, index) => {
                  const options = Array.isArray(question.options)
                    ? question.options.filter((option): option is string => typeof option === "string")
                    : [];
                  return (
                    <fieldset className="practice-question" key={question.id}>
                      <legend>{index + 1}. {question.prompt}</legend>
                      {options.length > 0 ? options.map((option) => (
                        <label className="practice-option" key={option}>
                          <input
                            checked={answers[question.id] === option}
                            name={question.id}
                            onChange={() => setAnswers((current) => ({ ...current, [question.id]: option }))}
                            type="radio"
                          />
                          <span>{option}</span>
                        </label>
                      )) : (
                        <input
                          className="practice-text-answer"
                          onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                          value={answers[question.id] || ""}
                        />
                      )}
                    </fieldset>
                  );
                })}
                {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
                <button className="primary-button" type="submit">تصحيح الاختبار</button>
              </form>
            )}
            {result && (
              <div className="practice-result" role="status">
                <strong>النتيجة: {result.percentage}%</strong>
                <span>{result.score} من {result.maxScore} نقطة</span>
                {result.results.map((item, index) => (
                  <div className={item.correct ? "answer-result correct" : "answer-result incorrect"} key={item.questionId}>
                    <strong>السؤال {index + 1}: {item.correct ? "إجابة صحيحة" : "إجابة غير صحيحة"}</strong>
                    {item.explanation && <p>{item.explanation}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {attempts.length > 0 && (
        <section className="surface-card admin-list-card">
          <div className="card-heading"><div><span className="eyebrow">محاولاتك</span><h2>سجل الممارسة</h2></div></div>
          <div className="admin-subject-list">
            {attempts.map((attempt) => (
              <article className="admin-subject-row" key={attempt.id}>
                <div className="admin-subject-copy"><strong>{attempt.quiz.title}</strong><span>{attempt.quiz.subject.name} · {new Date(attempt.createdAt).toLocaleString("ar-EG")}</span></div>
                <strong>{attempt.maxScore === 0 ? "—" : `${Math.round((attempt.score / attempt.maxScore) * 100)}%`}</strong>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
