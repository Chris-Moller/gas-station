import { mnemonicToAccount, HDAccount } from "viem/accounts";
import { db } from "../db/index.js";
import { wallets } from "../db/schema.js";
import { eq, max } from "drizzle-orm";

const HD_MNEMONIC = process.env.HD_MNEMONIC || "test test test test test test test test test test test junk";

export function deriveWallet(index: number): { address: string; path: string } {
  const path = `m/44'/60'/0'/0/${index}` as const;
  const account = mnemonicToAccount(HD_MNEMONIC, { addressIndex: index });
  return {
    address: account.address.toLowerCase(),
    path,
  };
}

export function getHDAccount(index: number): HDAccount {
  return mnemonicToAccount(HD_MNEMONIC, { addressIndex: index });
}

export async function provisionWallet(userAddress: string): Promise<{
  walletAddress: string;
  derivationPath: string;
  hdIndex: number;
}> {
  const result = await db
    .select({ maxIndex: max(wallets.hdIndex) })
    .from(wallets)
    .get();

  const nextIndex = (result?.maxIndex ?? -1) + 1;
  const { address, path } = deriveWallet(nextIndex);

  await db.insert(wallets).values({
    userAddress,
    derivationPath: path,
    walletAddress: address,
    hdIndex: nextIndex,
  });

  return { walletAddress: address, derivationPath: path, hdIndex: nextIndex };
}

export async function getUserWallets(userAddress: string) {
  return db
    .select()
    .from(wallets)
    .where(eq(wallets.userAddress, userAddress))
    .all();
}

export async function getWalletByAddress(walletAddress: string) {
  return db
    .select()
    .from(wallets)
    .where(eq(wallets.walletAddress, walletAddress.toLowerCase()))
    .get();
}
