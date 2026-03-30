import { FastifyInstance } from "fastify";
import { authenticate } from "./auth.js";
import { getDepositsForUser, getDepositsForWallet } from "../services/monitor.js";
import { getWalletByAddress } from "../services/wallet.js";

export async function depositRoutes(app: FastifyInstance) {
  app.get("/deposits", async (req, reply) => {
    const userAddress = await authenticate(req);
    if (!userAddress) {
      return reply.status(401).send({ error: "Not authenticated" });
    }

    const userDeposits = await getDepositsForUser(userAddress);
    reply.send(userDeposits);
  });

  app.get<{ Params: { walletAddress: string } }>(
    "/deposits/:walletAddress",
    async (req, reply) => {
      const userAddress = await authenticate(req);
      if (!userAddress) {
        return reply.status(401).send({ error: "Not authenticated" });
      }

      const wallet = await getWalletByAddress(req.params.walletAddress);
      if (!wallet || wallet.userAddress !== userAddress) {
        return reply.status(404).send({ error: "Wallet not found" });
      }

      const walletDeposits = await getDepositsForWallet(req.params.walletAddress);
      reply.send(walletDeposits);
    }
  );
}
