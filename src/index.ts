import Fastify from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import { initDb } from "./db/index.js";
import { authRoutes } from "./routes/auth.js";
import { walletRoutes } from "./routes/wallets.js";
import { depositRoutes } from "./routes/deposits.js";
import { withdrawalRoutes } from "./routes/withdrawals.js";
import { pollDeposits } from "./services/monitor.js";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

async function main() {
  initDb();

  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true, credentials: true });
  await app.register(cookie);

  app.get("/health", async () => ({ status: "ok" }));

  await app.register(authRoutes);
  await app.register(walletRoutes);
  await app.register(depositRoutes);
  await app.register(withdrawalRoutes);

  // Poll for deposits every 30 seconds
  const POLL_INTERVAL = Number(process.env.POLL_INTERVAL || 30_000);
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  app.addHook("onReady", () => {
    if (process.env.ENABLE_MONITOR === "true") {
      pollTimer = setInterval(async () => {
        try {
          const found = await pollDeposits();
          if (found > 0) {
            app.log.info(`Found ${found} new deposits`);
          }
        } catch (err) {
          app.log.error(err, "Deposit polling error");
        }
      }, POLL_INTERVAL);
    }
  });

  app.addHook("onClose", () => {
    if (pollTimer) clearInterval(pollTimer);
  });

  await app.listen({ port: PORT, host: HOST });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
