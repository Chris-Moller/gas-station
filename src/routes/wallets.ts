import { FastifyInstance } from "fastify";
import { authenticate } from "./auth.js";
import { provisionWallet, getUserWallets } from "../services/wallet.js";

export async function walletRoutes(app: FastifyInstance) {
  app.post("/wallets", async (req, reply) => {
    const userAddress = await authenticate(req);
    if (!userAddress) {
      return reply.status(401).send({ error: "Not authenticated" });
    }

    const wallet = await provisionWallet(userAddress);
    reply.status(201).send(wallet);
  });

  app.get("/wallets", async (req, reply) => {
    const userAddress = await authenticate(req);
    if (!userAddress) {
      return reply.status(401).send({ error: "Not authenticated" });
    }

    const userWallets = await getUserWallets(userAddress);
    reply.send(userWallets);
  });
}
