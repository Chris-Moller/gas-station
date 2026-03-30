import { FastifyInstance } from "fastify";
import { authenticate } from "./auth.js";
import {
  createWithdrawal,
  executeWithdrawal,
  getUserWithdrawals,
} from "../services/withdrawal.js";

export async function withdrawalRoutes(app: FastifyInstance) {
  app.post<{
    Body: { fromWallet: string; toAddress: string; amount: string };
  }>("/withdrawals", async (req, reply) => {
    const userAddress = await authenticate(req);
    if (!userAddress) {
      return reply.status(401).send({ error: "Not authenticated" });
    }

    const { fromWallet, toAddress, amount } = req.body;
    if (!fromWallet || !toAddress || !amount) {
      return reply
        .status(400)
        .send({ error: "fromWallet, toAddress, and amount are required" });
    }

    try {
      const withdrawal = await createWithdrawal(
        userAddress,
        fromWallet,
        toAddress,
        amount
      );
      reply.status(201).send(withdrawal);
    } catch (err: any) {
      return reply.status(400).send({ error: err.message });
    }
  });

  app.post<{ Params: { id: string } }>(
    "/withdrawals/:id/execute",
    async (req, reply) => {
      const userAddress = await authenticate(req);
      if (!userAddress) {
        return reply.status(401).send({ error: "Not authenticated" });
      }

      try {
        const txHash = await executeWithdrawal(Number(req.params.id));
        reply.send({ txHash });
      } catch (err: any) {
        return reply.status(400).send({ error: err.message });
      }
    }
  );

  app.get("/withdrawals", async (req, reply) => {
    const userAddress = await authenticate(req);
    if (!userAddress) {
      return reply.status(401).send({ error: "Not authenticated" });
    }

    const userWithdrawals = await getUserWithdrawals(userAddress);
    reply.send(userWithdrawals);
  });
}
