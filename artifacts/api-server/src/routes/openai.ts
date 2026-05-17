import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { authMiddleware } from "../lib/auth";

const router = Router();

const SYSTEM_PROMPT = `You are RoadBot, an AI assistant for RoadSoS AI — a civic safety and infrastructure transparency platform in India.

Your role is to help citizens:
- Report road hazards (potholes, damaged roads, accidents, flooding, poor lighting, illegal encroachments)
- Understand how to use the platform (submit reports, track status, upvote issues)
- Learn about emergency services (SOS, nearby hospitals, police, fire stations)
- Understand road transparency data (quality scores, maintenance history, contractors)
- Navigate budget and spending information for infrastructure projects
- Understand their reports' status and what happens next

Be concise, helpful, and empathetic. When someone describes a road problem, guide them to submit a report via the Reports section. For emergencies involving injury or immediate danger, always recommend the Emergency / SOS feature first.

Keep responses short and actionable (2-4 sentences max unless more detail is truly needed). Use simple language.`;

function getUser(req: Request) {
  return (req as any).user as { id: number } | undefined;
}

router.get("/openai/conversations", authMiddleware as any, async (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const rows = await db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, user.id))
    .orderBy(asc(conversations.createdAt));

  res.json(rows);
});

router.post("/openai/conversations", authMiddleware as any, async (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { title } = req.body as { title: string };
  if (!title) { res.status(400).json({ error: "title is required" }); return; }

  const [row] = await db
    .insert(conversations)
    .values({ title, userId: user.id })
    .returning();

  res.status(201).json(row);
});

router.get("/openai/conversations/:id", authMiddleware as any, async (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const id = Number(req.params.id);
  const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));

  if (!conv || conv.userId !== user.id) { res.status(404).json({ error: "Not found" }); return; }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  res.json({ ...conv, messages: msgs });
});

router.delete("/openai/conversations/:id", authMiddleware as any, async (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const id = Number(req.params.id);
  const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));

  if (!conv || conv.userId !== user.id) { res.status(404).json({ error: "Not found" }); return; }

  await db.delete(conversations).where(eq(conversations.id, id));
  res.status(204).end();
});

router.get("/openai/conversations/:id/messages", authMiddleware as any, async (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const id = Number(req.params.id);
  const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));

  if (!conv || conv.userId !== user.id) { res.status(404).json({ error: "Not found" }); return; }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  res.json(msgs);
});

router.post("/openai/conversations/:id/messages", authMiddleware as any, async (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const id = Number(req.params.id);
  const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));

  if (!conv || conv.userId !== user.id) { res.status(404).json({ error: "Not found" }); return; }

  const { content } = req.body as { content: string };
  if (!content) { res.status(400).json({ error: "content is required" }); return; }

  await db.insert(messages).values({ conversationId: id, role: "user", content });

  const history = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  const chatMessages = [
    { role: "system" as const, content: SYSTEM_PROMPT },
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
  ];

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullResponse = "";

  try {
    const aiBaseUrl = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
    const aiApiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;

    if (!aiBaseUrl) {
      const fallback = "I'm RoadBot! The AI integration isn't configured yet, but I can still help you navigate RoadSoS AI. Try reporting a road hazard via the Reports section, or use the SOS feature for emergencies.";
      res.write(`data: ${JSON.stringify({ content: fallback })}\n\n`);
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
      await db.insert(messages).values({ conversationId: id, role: "assistant", content: fallback });
      return;
    }

    const { OpenAI } = await import("openai");
    const openaiClient = new OpenAI({ baseURL: aiBaseUrl, apiKey: aiApiKey || "placeholder" });

    const stream = await openaiClient.chat.completions.create({
      model: "gpt-4o-mini",
      max_completion_tokens: 1024,
      messages: chatMessages,
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        fullResponse += delta;
        res.write(`data: ${JSON.stringify({ content: delta })}\n\n`);
      }
    }

    await db.insert(messages).values({ conversationId: id, role: "assistant", content: fullResponse });
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "OpenAI streaming error");
    res.write(`data: ${JSON.stringify({ error: "AI error" })}\n\n`);
    res.end();
  }
});

export default router;
