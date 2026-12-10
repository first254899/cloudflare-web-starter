import { z } from "zod";
import type { StarterApp } from "../../app";
import { getSession, trustedOrigins } from "../auth/auth";
import { enableSessionCors } from "../auth/routes";
import { readTextFile } from "../files/storage";
import { chunkText, mockProvider, workersAiProvider } from "./retrieval";

const prefix = "/api/v1/rag";
const documentSchema = z.object({
  title: z.string().trim().min(1).max(100),
  text: z.string().trim().min(1).max(12_000),
});
const questionSchema = z.object({
  document: z.uuid(),
  question: z.string().trim().min(1).max(500),
});
const chunksSchema = z.array(z.string()).min(1).max(200);
type RagEnv = Omit<Env, "RAG_MODE"> & {
  RAG_MODE: string;
  AI?: Ai;
  VECTORS?: VectorizeIndex;
  RAG_EMBEDDING_MODEL?: string;
  RAG_ANSWER_MODEL?: string;
};

function provider(env: RagEnv) {
  if (env.RAG_MODE === "mock") return mockProvider;
  if (
    env.RAG_MODE !== "cloud" ||
    !env.AI ||
    !env.VECTORS ||
    !env.RAG_EMBEDDING_MODEL ||
    !env.RAG_ANSWER_MODEL
  ) {
    throw new Error("Invalid RAG provider configuration");
  }
  return workersAiProvider({
    ai: env.AI,
    index: env.VECTORS,
    embeddingModel: env.RAG_EMBEDDING_MODEL,
    answerModel: env.RAG_ANSWER_MODEL,
  });
}

async function readJson(
  body: ReadableStream<Uint8Array> | null,
): Promise<unknown> {
  const text = await readTextFile(body);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const objectKey = (owner: string, document: string) =>
  `rag/${encodeURIComponent(owner)}/${document}.json`;

export function install(app: StarterApp) {
  enableSessionCors(prefix, ["POST"]);
  app.post(`${prefix}/documents`, async (c) => {
    const session = await getSession(c.env, c.req.raw.headers);
    if (!session) return c.body(null, 401);
    if (!trustedOrigins(c.env).includes(c.req.header("Origin") ?? ""))
      return c.body(null, 403);
    const input = documentSchema.safeParse(await readJson(c.req.raw.body));
    if (!input.success)
      return c.json(
        {
          error: {
            code: "INVALID_DOCUMENT",
            message: "Provide a title and at most 12000 characters of text.",
          },
        },
        400,
      );
    const owner = session.user.id;
    if (
      !(await c.env.COORDINATOR.getByName(`rag-ingest:${owner}`).allow(
        10,
        3_600_000,
      ))
    )
      return c.body(null, 429);
    const id = crypto.randomUUID();
    const chunks = chunkText(input.data.text);
    await c.env.FILES.put(
      objectKey(owner, id),
      JSON.stringify({ title: input.data.title, chunks }),
    );
    try {
      await provider(c.env).index(id, chunks);
    } catch (error) {
      await c.env.FILES.delete(objectKey(owner, id));
      throw error;
    }
    return c.json({ id, chunks: chunks.length }, 201);
  });

  app.post(`${prefix}/answer`, async (c) => {
    const session = await getSession(c.env, c.req.raw.headers);
    if (!session) return c.body(null, 401);
    if (!trustedOrigins(c.env).includes(c.req.header("Origin") ?? ""))
      return c.body(null, 403);
    const input = questionSchema.safeParse(await readJson(c.req.raw.body));
    if (!input.success) return c.body(null, 400);
    const { question, document } = input.data;
    const owner = session.user.id;
    if (
      !(await c.env.COORDINATOR.getByName(`rag-ask:${owner}`).allow(
        30,
        3_600_000,
      ))
    )
      return c.body(null, 429);
    const file = await c.env.FILES.get(objectKey(owner, document));
    if (!file) return c.body(null, 404);
    const { title, chunks } = z
      .object({ title: z.string(), chunks: chunksSchema })
      .parse(await file.json());
    const selected = provider(c.env);
    const sources = await selected.retrieve(document, chunks, question);
    return c.json({
      answer: await selected.answer(question, sources),
      sources: sources.map(({ index, text }) => ({
        citation: index + 1,
        title,
        text,
      })),
    });
  });
}
