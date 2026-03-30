import { describe, it, expect, beforeAll, afterAll } from "vitest";
import Fastify, { FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import { authRoutes } from "../src/routes/auth.js";
import { walletRoutes } from "../src/routes/wallets.js";
import { depositRoutes } from "../src/routes/deposits.js";
import { withdrawalRoutes } from "../src/routes/withdrawals.js";

let app: FastifyInstance;

beforeAll(async () => {
  process.env.DATABASE_URL = ":memory:";

  // Re-init DB for in-memory
  const { initDb } = await import("../src/db/index.js");
  initDb();

  app = Fastify();
  await app.register(cors, { origin: true, credentials: true });
  await app.register(cookie);
  app.get("/health", async () => ({ status: "ok" }));
  await app.register(authRoutes);
  await app.register(walletRoutes);
  await app.register(depositRoutes);
  await app.register(withdrawalRoutes);
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

describe("Health endpoint", () => {
  it("returns ok", async () => {
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok" });
  });
});

describe("Auth endpoints", () => {
  it("GET /auth/nonce returns a nonce", async () => {
    const res = await app.inject({ method: "GET", url: "/auth/nonce" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.nonce).toBeDefined();
    expect(typeof body.nonce).toBe("string");
  });

  it("POST /auth/login rejects missing body", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: {},
    });
    expect(res.statusCode).toBe(400);
  });

  it("GET /auth/me rejects unauthenticated requests", async () => {
    const res = await app.inject({ method: "GET", url: "/auth/me" });
    expect(res.statusCode).toBe(401);
  });
});

describe("Wallet endpoints", () => {
  it("POST /wallets rejects unauthenticated requests", async () => {
    const res = await app.inject({ method: "POST", url: "/wallets" });
    expect(res.statusCode).toBe(401);
  });

  it("GET /wallets rejects unauthenticated requests", async () => {
    const res = await app.inject({ method: "GET", url: "/wallets" });
    expect(res.statusCode).toBe(401);
  });
});

describe("Deposit endpoints", () => {
  it("GET /deposits rejects unauthenticated requests", async () => {
    const res = await app.inject({ method: "GET", url: "/deposits" });
    expect(res.statusCode).toBe(401);
  });
});

describe("Withdrawal endpoints", () => {
  it("POST /withdrawals rejects unauthenticated requests", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/withdrawals",
      payload: {},
    });
    expect(res.statusCode).toBe(401);
  });

  it("GET /withdrawals rejects unauthenticated requests", async () => {
    const res = await app.inject({ method: "GET", url: "/withdrawals" });
    expect(res.statusCode).toBe(401);
  });
});

describe("Wallet service", () => {
  it("derives deterministic wallets from mnemonic", async () => {
    const { deriveWallet } = await import("../src/services/wallet.js");
    const w0 = deriveWallet(0);
    const w1 = deriveWallet(1);

    expect(w0.address).toMatch(/^0x[a-f0-9]{40}$/);
    expect(w1.address).toMatch(/^0x[a-f0-9]{40}$/);
    expect(w0.address).not.toBe(w1.address);

    // Deterministic
    const w0Again = deriveWallet(0);
    expect(w0Again.address).toBe(w0.address);
  });
});
