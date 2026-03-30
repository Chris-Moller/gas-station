import { FastifyInstance } from "fastify";
import { generateNonce, SiweMessage } from "siwe";
import { randomUUID } from "crypto";
import { db } from "../db/index.js";
import { users, sessions } from "../db/schema.js";
import { eq } from "drizzle-orm";

export async function authRoutes(app: FastifyInstance) {
  app.get("/auth/nonce", async (_req, reply) => {
    const nonce = generateNonce();
    reply.send({ nonce });
  });

  app.post<{
    Body: { message: string; signature: string };
  }>("/auth/login", async (req, reply) => {
    const { message, signature } = req.body;

    if (!message || !signature) {
      return reply.status(400).send({ error: "message and signature required" });
    }

    try {
      const siweMessage = new SiweMessage(message);
      const { data: verified } = await siweMessage.verify({ signature });
      const address = verified.address.toLowerCase();

      const existing = await db
        .select()
        .from(users)
        .where(eq(users.address, address))
        .get();

      if (!existing) {
        await db.insert(users).values({ address });
      }

      const sessionId = randomUUID();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await db.insert(sessions).values({
        id: sessionId,
        userAddress: address,
        nonce: verified.nonce,
        expiresAt,
      });

      reply
        .header("set-cookie", `session=${sessionId}; HttpOnly; Path=/; SameSite=Strict; Max-Age=86400`)
        .send({ address, sessionId });
    } catch (err) {
      return reply.status(401).send({ error: "Invalid SIWE signature" });
    }
  });

  app.get("/auth/me", async (req, reply) => {
    const sessionId = extractSession(req.headers.cookie);
    if (!sessionId) {
      return reply.status(401).send({ error: "Not authenticated" });
    }

    const session = await db
      .select()
      .from(sessions)
      .where(eq(sessions.id, sessionId))
      .get();

    if (!session || session.expiresAt < new Date()) {
      return reply.status(401).send({ error: "Session expired" });
    }

    reply.send({ address: session.userAddress });
  });

  app.post("/auth/logout", async (req, reply) => {
    const sessionId = extractSession(req.headers.cookie);
    if (sessionId) {
      await db.delete(sessions).where(eq(sessions.id, sessionId));
    }
    reply
      .header("set-cookie", "session=; HttpOnly; Path=/; Max-Age=0")
      .send({ ok: true });
  });
}

function extractSession(cookie?: string): string | null {
  if (!cookie) return null;
  const match = cookie.match(/session=([^;]+)/);
  return match?.[1] ?? null;
}

export async function authenticate(
  req: { headers: { cookie?: string; authorization?: string } },
): Promise<string | null> {
  const sessionId =
    extractSession(req.headers.cookie) ||
    req.headers.authorization?.replace("Bearer ", "");

  if (!sessionId) return null;

  const session = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .get();

  if (!session || session.expiresAt < new Date()) return null;
  return session.userAddress;
}
