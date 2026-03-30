import { createWalletClient, http, parseEther } from "viem";
import { mainnet } from "viem/chains";
import { db } from "../db/index.js";
import { withdrawals, wallets } from "../db/schema.js";
import { eq, and } from "drizzle-orm";
import { getHDAccount } from "./wallet.js";

const RPC_URL = process.env.RPC_URL || "https://eth.llamarpc.com";
const CHAIN_ID = Number(process.env.CHAIN_ID || "1");

const chains: Record<number, typeof mainnet> = {
  1: mainnet,
};

export async function createWithdrawal(
  userAddress: string,
  fromWallet: string,
  toAddress: string,
  amount: string
): Promise<{ id: number; status: string }> {
  const wallet = await db
    .select()
    .from(wallets)
    .where(
      and(
        eq(wallets.walletAddress, fromWallet.toLowerCase()),
        eq(wallets.userAddress, userAddress)
      )
    )
    .get();

  if (!wallet) {
    throw new Error("Wallet not found or not owned by user");
  }

  const result = await db
    .insert(withdrawals)
    .values({
      userAddress,
      fromWallet: fromWallet.toLowerCase(),
      toAddress: toAddress.toLowerCase(),
      amount,
      status: "pending",
    })
    .returning();

  return { id: result[0].id, status: "pending" };
}

export async function executeWithdrawal(withdrawalId: number): Promise<string> {
  const withdrawal = await db
    .select()
    .from(withdrawals)
    .where(eq(withdrawals.id, withdrawalId))
    .get();

  if (!withdrawal) throw new Error("Withdrawal not found");
  if (withdrawal.status !== "pending") throw new Error("Withdrawal not in pending state");

  const wallet = await db
    .select()
    .from(wallets)
    .where(eq(wallets.walletAddress, withdrawal.fromWallet))
    .get();

  if (!wallet) throw new Error("Source wallet not found");

  const account = getHDAccount(wallet.hdIndex);
  const chain = chains[CHAIN_ID] || mainnet;

  const client = createWalletClient({
    account,
    chain,
    transport: http(RPC_URL),
  });

  try {
    await db
      .update(withdrawals)
      .set({ status: "submitted", updatedAt: new Date() })
      .where(eq(withdrawals.id, withdrawalId));

    const txHash = await client.sendTransaction({
      to: withdrawal.toAddress as `0x${string}`,
      value: parseEther(withdrawal.amount),
    });

    await db
      .update(withdrawals)
      .set({ txHash, status: "confirmed", updatedAt: new Date() })
      .where(eq(withdrawals.id, withdrawalId));

    return txHash;
  } catch (err) {
    await db
      .update(withdrawals)
      .set({ status: "failed", updatedAt: new Date() })
      .where(eq(withdrawals.id, withdrawalId));

    throw err;
  }
}

export async function getUserWithdrawals(userAddress: string) {
  return db
    .select()
    .from(withdrawals)
    .where(eq(withdrawals.userAddress, userAddress))
    .all();
}
