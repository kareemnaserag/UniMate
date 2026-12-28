import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { z } from "zod";
import { headers } from "next/headers";
import { consumeRateLimit } from "@/lib/rate-limit";

const askSchema = z.object({
  question: z.string().trim().min(3).max(3000),
  subjectId: z.string().min(1).nullable().optional(),
  conversationId: z.string().min(1).nullable().optional(),
});

function termsFor(question: string) {
  return [...new Set(
    question
      .toLowerCase()
      .replace(/[^\p{L}\p{N}_]+/gu, " ")
      .split(/\s+/)
      .filter((term) => term.length >= 2),
  )];
}

export async function POST(request: Request) {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  const limiter = await consumeRateLimit(`ai:${forwardedFor || "unknown"}`, 20, 15 * 60 * 1000);
  if (limiter.unavailable) {
    return NextResponse.json({ error: "خدمة الحماية غير متاحة مؤقتًا. حاول لاحقًا." }, { status: 503 });
  }
  if (!limiter.allowed) {
    return NextResponse.json(
      { error: "تجاوزت عدد أسئلة المساعد المسموح بها مؤقتًا." },
      { status: 429, headers: { "Retry-After": String(limiter.retryAfterSeconds) } },
    );
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const body = await validateJson(request, askSchema);
  if (!body.success) return body.response;

  const database = getPrismaClient();
  let conversation;
  if (body.data.conversationId) {
    conversation = await database.aIConversation.findFirst({
      where: { id: body.data.conversationId, userId: user.id },
    });
    if (!conversation) return NextResponse.json({ error: "المحادثة غير موجودة." }, { status: 404 });
  } else {
    conversation = await database.aIConversation.create({
      data: {
        userId: user.id,
        title: body.data.question.slice(0, 80),
      },
    });
  }

  await database.aIMessage.create({
    data: { conversationId: conversation.id, role: "USER", content: body.data.question },
  });

  const chunks = await database.aIChunk.findMany({
    where: {
      document: {
        status: "INDEXED",
        ...(body.data.subjectId ? { subjectId: body.data.subjectId } : {}),
      },
    },
    include: { document: true },
    take: 500,
  });

  const terms = termsFor(body.data.question);
  const retrieved = chunks
    .map((chunk) => {
      const text = chunk.content.toLowerCase();
      const score = terms.reduce((sum, term) => sum + (text.includes(term) ? 1 : 0), 0);
      return { chunk, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const citations = retrieved.map(({ chunk }) => ({
    documentId: chunk.documentId,
    title: chunk.document.title,
    sourceLabel: chunk.document.sourceLabel,
    section: chunk.section,
    pageLabel: chunk.pageLabel,
  }));

  if (retrieved.length === 0) {
    const answer = "لا توجد مقاطع معتمدة أو مفهرسة مرتبطة بهذا السؤال. أعد صياغة السؤال أو اطلب من الإدارة إضافة وفهرسة المحاضرة المطلوبة.";
    await database.aIMessage.create({
      data: {
        conversationId: conversation.id,
        role: "ASSISTANT",
        content: answer,
        citations: [],
      },
    });
    return NextResponse.json({ conversationId: conversation.id, answer, citations: [], retrieved: false });
  }

  const apiKey = process.env.AI_API_KEY;
  const apiUrl = process.env.AI_API_URL;
  const model = process.env.AI_MODEL;
  if (!apiKey || !apiUrl || !model) {
    const answer = "تم العثور على مراجع معتمدة، لكن مزود الذكاء الاصطناعي غير مضبوط حاليًا. لم يتم توليد إجابة تخيلية.";
    await database.aIMessage.create({
      data: {
        conversationId: conversation.id,
        role: "ASSISTANT",
        content: answer,
        citations,
      },
    });
    return NextResponse.json({
      conversationId: conversation.id,
      answer,
      citations,
      retrieved: true,
      providerConfigured: false,
    });
  }

  let providerUrl: URL;
  try {
    providerUrl = new URL(apiUrl);
  } catch {
    return NextResponse.json({
      conversationId: conversation.id,
      answer: "عنوان مزود الذكاء الاصطناعي غير صالح.",
      citations,
      retrieved: true,
      providerConfigured: false,
    }, { status: 503 });
  }
  if (providerUrl.protocol !== "https:" && process.env.NODE_ENV === "production") {
    return NextResponse.json({
      conversationId: conversation.id,
      answer: "مزود الذكاء الاصطناعي يجب أن يستخدم HTTPS في الإنتاج.",
      citations,
      retrieved: true,
      providerConfigured: false,
    }, { status: 503 });
  }

  const context = retrieved
    .map(({ chunk }, index) => `[مرجع ${index + 1}: ${chunk.document.sourceLabel}]\\n${chunk.content}`)
    .join("\\n\\n");
  try {
    const response = await fetch(providerUrl, {
      method: "POST",
      signal: AbortSignal.timeout(20_000),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          {
            role: "system",
            content: "أنت مساعد دراسي عربي لمنصة جامعية. استخدم فقط المقاطع المسترجعة التالية. لا تخترع معلومات أو مراجع. إذا كانت المقاطع لا تغطي السؤال، قل ذلك بوضوح. اذكر المراجع المرقمة.",
          },
          {
            role: "user",
            content: `السؤال: ${body.data.question}\\n\\nالمقاطع المعتمدة:\\n${context}`,
          },
        ],
      }),
    });
    if (!response.ok) {
      const providerError = await response.text();
      await database.aIMessage.create({
        data: {
          conversationId: conversation.id,
          role: "ASSISTANT",
          content: "تعذر الاتصال بمزود الذكاء الاصطناعي حاليًا. تم الاحتفاظ بالمقاطع المسترجعة فقط ولم تُستخدم أي معلومات خارجية.",
          citations,
        },
      });
      console.error("AI provider request failed.", response.status, providerError.slice(0, 500));
      return NextResponse.json({
        conversationId: conversation.id,
        answer: "تعذر الاتصال بمزود الذكاء الاصطناعي حاليًا.",
        citations,
        retrieved: true,
        providerConfigured: true,
      }, { status: 502 });
    }
    const payload: unknown = await response.json();
    const result = z.object({
      choices: z.array(z.object({
        message: z.object({ content: z.string() }),
      })).min(1),
    }).safeParse(payload);
    if (!result.success) {
      throw new Error("The AI provider returned an unexpected response.");
    }
    const answer = result.data.choices[0].message.content.trim();
    await database.aIMessage.create({
      data: { conversationId: conversation.id, role: "ASSISTANT", content: answer, citations },
    });
    return NextResponse.json({ conversationId: conversation.id, answer, citations, retrieved: true, providerConfigured: true });
  } catch (error) {
    console.error("Unable to generate AI answer.", error);
    await database.aIMessage.create({
      data: {
        conversationId: conversation.id,
        role: "ASSISTANT",
        content: "تعذر توليد الإجابة بسبب خطأ في مزود الذكاء الاصطناعي.",
        citations,
      },
    });
    return NextResponse.json({
      conversationId: conversation.id,
      answer: "تعذر توليد الإجابة حاليًا.",
      citations,
      retrieved: true,
      providerConfigured: true,
    }, { status: 502 });
  }
}
