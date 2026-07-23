import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth/session";
import { rateLimit } from "@/lib/ratelimit";
import { getAIProvider, type ChatMessage } from "@/lib/ai";
import { buildCoachContext, getRecentMessagesForContext } from "@/actions/coach";

const MAX_MESSAGE_LENGTH = 2000;
const MAX_IMAGE_URL_LENGTH = 2000;

function isValidImageUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_IMAGE_URL_LENGTH) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  let userId: number;
  try {
    userId = await requireUserId();
  } catch {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  // Bounds OpenAI cost per user — separate from the general per-IP limit in proxy.ts.
  const { success } = await rateLimit(`coach:${userId}`, { limit: 20, windowSeconds: 3600 });
  if (!success) {
    return NextResponse.json({ error: "You've sent a lot of messages — try again in a bit." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const imageUrl = isValidImageUrl(body?.imageUrl) ? body.imageUrl : null;
  if ((!message && !imageUrl) || message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json({ error: "Invalid message" }, { status: 400 });
  }

  await prisma.coachMessage.create({ data: { userId, role: "user", content: message, imageUrl } });

  const [context, history] = await Promise.all([
    buildCoachContext(userId),
    getRecentMessagesForContext(userId, 20),
  ]);
  const messages: ChatMessage[] = [{ role: "system", content: context }, ...history];

  const provider = getAIProvider();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let fullReply = "";
      try {
        for await (const chunk of provider.streamChatCompletion(messages)) {
          fullReply += chunk;
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (err) {
        console.error("Coach stream error", err);
        const fallback = "\n\n(Sorry, something went wrong generating a response. Please try again.)";
        fullReply += fallback;
        controller.enqueue(encoder.encode(fallback));
      }
      if (fullReply.trim()) {
        await prisma.coachMessage.create({ data: { userId, role: "assistant", content: fullReply } });
      }
      controller.close();
    },
  });

  return new NextResponse(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
