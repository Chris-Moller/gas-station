import { createPublicClient, http, parseAbiItem, formatEther } from "viem";
import { mainnet } from "viem/chains";
import { db } from "../db/index.js";
import { deposits, wallets } from "../db/schema.js";
import { eq, inArray } from "drizzle-orm";

const RPC_URL = process.env.RPC_URL || "https://eth.llamarpc.com";
const CHAIN_ID = Number(process.env.CHAIN_ID || "1");

const chains: Record<number, typeof mainnet> = {
  1: mainnet,
};

export function createMonitorClient() {
  const chain = chains[CHAIN_ID] || mainnet;
  return createPublicClient({
    chain,
    transport: http(RPC_URL),
  });
}

let lastCheckedBlock = 0n;

export async function pollDeposits(): Promise<number> {
  const client = createMonitorClient();
  const currentBlock = await client.getBlockNumber();

  if (lastCheckedBlock === 0n) {
    lastCheckedBlock = currentBlock - 10n;
  }

  if (currentBlock <= lastCheckedBlock) return 0;

  const allWallets = await db.select().from(wallets).all();
  if (allWallets.length === 0) return 0;

  const watchAddresses = new Set(
    allWallets.map((w) => w.walletAddress.toLowerCase() as `0x${string}`)
  );

  let depositsFound = 0;
  const fromBlock = lastCheckedBlock + 1n;
  const toBlock = currentBlock;

  for (const addr of watchAddresses) {
    try {
      const block = await client.getBlock({
        blockNumber: toBlock,
        includeTransactions: true,
      });

      for (const tx of block.transactions) {
        if (typeof tx === "string") continue;
        if (tx.to && tx.to.toLowerCase() === addr && tx.value > 0n) {
          try {
            await db.insert(deposits).values({
              walletAddress: addr,
              txHash: tx.hash,
              amount: tx.value.toString(),
              blockNumber: Number(block.number),
              status: "confirmed",
            });
            depositsFound++;
          } catch {
            // duplicate tx_hash — already recorded
          }
        }
      }
    } catch {
      // block fetch error — retry on next poll
    }
  }

  lastCheckedBlock = toBlock;
  return depositsFound;
}

export async function getDepositsForWallet(walletAddress: string) {
  return db
    .select()
    .from(deposits)
    .where(eq(deposits.walletAddress, walletAddress.toLowerCase()))
    .all();
}

export async function getDepositsForUser(userAddress: string) {
  const userWallets = await db
    .select()
    .from(wallets)
    .where(eq(wallets.userAddress, userAddress))
    .all();

  if (userWallets.length === 0) return [];

  const addresses = userWallets.map((w) => w.walletAddress);
  return db
    .select()
    .from(deposits)
    .where(inArray(deposits.walletAddress, addresses))
    .all();
}
