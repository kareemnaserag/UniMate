import { NextResponse } from "next/server";
import { PostStatus } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getPrismaClient } from "@/lib/prisma";
import { validateJson } from "@/lib/validate-json";
import { awardVerifiedXP, awardAchievementOnce } from "@/lib/gamification";
import { z } from "zod";

const postSchema = z.object({
  type: z.enum(["DISCUSSION", "QUESTION", "RESOURCE"]),
  subjectId: z.string().min(1).nullable().optional(),
  title: z.string().trim().min(1).max(160).nullable().optional(),
  body: z.string().trim().min(1).max(10000),
  resourceUrl: z.url().max(2048).nullable().optional(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subjectId");
  const posts = await getPrismaClient().communityPost.findMany({
    where: {
      status: PostStatus.PUBLISHED,
      ...(subjectId ? { subjectId } : {}),
    },
    include: {
      author: { select: { id: true, name: true } },
      subject: { select: { id: true, name: true } },
      comments: {
        where: { status: "PUBLISHED" },
        include: {
          author: { select: { id: true, name: true } },
          replies: { include: { author: { select: { id: true, name: true } } } },
          likes: user ? { where: { userId: user.id }, select: { id: true } } : false,
        },
        orderBy: { createdAt: "asc" },
      },
      likes: user ? { where: { userId: user.id }, select: { id: true } } : false,
      reports: false,
      _count: { select: { comments: true, likes: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    posts: posts.map(({ likes, comments, _count, ...post }) => ({
      ...post,
      liked: user ? Array.isArray(likes) && likes.length > 0 : false,
      likeCount: _count.likes,
      commentCount: _count.comments,
      comments: comments.map(({ likes: commentLikes, ...comment }) => ({
        ...comment,
        liked: user ? Array.isArray(commentLikes) && commentLikes.length > 0 : false,
      })),
    })),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const body = await validateJson(request, postSchema);
  if (!body.success) return body.response;
  const post = await getPrismaClient().communityPost.create({
    data: {
      authorId: user.id,
      type: body.data.type,
      subjectId: body.data.subjectId ?? undefined,
      title: body.data.title ?? undefined,
      body: body.data.body,
      resourceUrl: body.data.resourceUrl ?? undefined,
      status: "PUBLISHED",
    },
  });
  await awardVerifiedXP(user.id, "CREATE_COMMUNITY_POST", 20, post.id);
  await awardAchievementOnce(user.id, "FIRST_POST");
  return NextResponse.json({ post }, { status: 201 });
}
