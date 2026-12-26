"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

const deckSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  subject: z.object({ id: z.string(), name: z.string() }).nullable(),
  cardCount: z.number(),
});

export function FlashcardWorkspace() {
  const [decks, setDecks] = useState<z.infer<typeof deckSchema>[]>([]);
  const [selected, setSelected] = useState<null | { deckId: string; cards: Array<{ id: string; front: string; back: string }>; index: number; flipped: boolean }>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/flashcards", { cache: "no-store" });
        const payload: unknown = await response.json();
        const parsed = z.object({ decks: z.array(deckSchema) }).safeParse(payload);
        if (active && parsed.success) setDecks(parsed.data.decks);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  async function openDeck(id: string) {
    const response = await fetch(`/api/flashcards/${id}`, { cache: "no-store" });
    const payload: unknown = await response.json();
    const parsed = z.object({
      deck: z.object({
        cards: z.array(z.object({ id: z.string(), front: z.string(), back: z.string() })),
      }),
    }).safeParse(payload);
    if (parsed.success) setSelected({ deckId: id, cards: parsed.data.deck.cards, index: 0, flipped: false });
  }

  async function review(known: boolean) {
    if (!selected) return;
    const card = selected.cards[selected.index];
    await fetch(`/api/flashcards/${selected.deckId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId: card.id, known }),
    });
    setSelected((current) => {
      if (!current) return current;
      if (current.index + 1 >= current.cards.length) return { ...current, index: 0, flipped: false };
      return { ...current, index: current.index + 1, flipped: false };
    });
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <span className="eyebrow">مراجعة قصيرة</span>
        <h1>البطاقات التعليمية</h1>
        <p>مجموعات رسمية منشورة من الإدارة مع جدولة مراجعة شخصية بسيطة.</p>
      </section>
      {loading ? (
        <section className="surface-card section-empty-card">جارٍ تحميل المجموعات…</section>
      ) : decks.length === 0 ? (
        <section className="surface-card section-empty-card">
          <h2>لا توجد بطاقات منشورة</h2>
          <p>ستظهر المجموعات الرسمية بعد إضافتها ونشرها.</p>
        </section>
      ) : (
        <div className="admin-grid">
          <section className="surface-card admin-list-card">
            <div className="card-heading"><div><span className="eyebrow">المجموعات</span><h2>اختر مجموعة</h2></div></div>
            <div className="admin-subject-list">
              {decks.map((deck) => (
                <button className="quiz-select-row" key={deck.id} onClick={() => openDeck(deck.id)} type="button">
                  <strong>{deck.title}</strong>
                  <span>{deck.subject?.name || "عام"} · {deck.cardCount} بطاقة</span>
                </button>
              ))}
            </div>
          </section>
          <section className="surface-card flashcard-stage">
            {!selected ? (
              <div className="admin-empty">اختر مجموعة لبدء المراجعة.</div>
            ) : (
              <>
                <button
                  className={selected.flipped ? "flashcard flipped" : "flashcard"}
                  onClick={() => setSelected((current) => current ? { ...current, flipped: !current.flipped } : current)}
                  type="button"
                >
                  <span>{selected.flipped ? "الجواب" : "السؤال"}</span>
                  <strong>{selected.flipped ? selected.cards[selected.index].back : selected.cards[selected.index].front}</strong>
                </button>
                <div className="admin-form-actions">
                  <button className="secondary-button" onClick={() => review(false)} type="button">تحتاج مراجعة</button>
                  <button className="primary-button" onClick={() => review(true)} type="button">تعرفها</button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
