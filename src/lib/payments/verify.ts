import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { getWalletAddresses } from "@/lib/settings";

type Chain = "solana" | "base" | "ethereum" | "tron";

const USDC_DECIMALS = 6;

export async function verifyPaymentOnChain(
  chain: Chain,
  txHash: string,
  expectedAmountUsdc: number,
): Promise<{ verified: boolean; reason?: string }> {
  const wallets = await getWalletAddresses();
  const wallet = wallets[chain];
  if (!wallet) {
    return { verified: false, reason: "Wallet not configured for chain" };
  }

  try {
    switch (chain) {
      case "solana":
        return await verifySolana(txHash, wallet, expectedAmountUsdc);
      case "base":
      case "ethereum":
        return await verifyEvm(chain, txHash, wallet, expectedAmountUsdc);
      case "tron":
        return await verifyTron(txHash, wallet, expectedAmountUsdc);
      default:
        return { verified: false, reason: "Unsupported chain" };
    }
  } catch (err) {
    return {
      verified: false,
      reason: err instanceof Error ? err.message : "Verification failed",
    };
  }
}

async function verifySolana(
  txHash: string,
  wallet: string,
  expectedUsdc: number,
): Promise<{ verified: boolean; reason?: string }> {
  const rpc = process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com";
  const res = await fetch(rpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getTransaction",
      params: [txHash, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0 }],
    }),
  });
  const json = await res.json();
  const tx = json.result;
  if (!tx) return { verified: false, reason: "Transaction not found" };

  const instructions = tx.transaction?.message?.instructions ?? [];
  const usdcMint = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
  const expectedLamports = expectedUsdc * 10 ** USDC_DECIMALS;

  for (const ix of instructions) {
    if (ix.parsed?.type === "transferChecked" || ix.parsed?.type === "transfer") {
      const info = ix.parsed.info;
      if (
        info?.destination === wallet ||
        info?.authority === wallet ||
        (info?.mint === usdcMint && (info?.destination === wallet || info?.source))
      ) {
        const amount = Number(info?.tokenAmount?.amount ?? info?.amount ?? 0);
        if (amount >= expectedLamports * 0.99) {
          return { verified: true };
        }
      }
    }
  }

  const meta = tx.meta?.postTokenBalances ?? [];
  for (const bal of meta) {
    if (bal.mint === usdcMint && bal.owner === wallet) {
      return { verified: true };
    }
  }

  return { verified: false, reason: "USDC transfer to wallet not found" };
}

async function verifyEvm(
  chain: "base" | "ethereum",
  txHash: string,
  wallet: string,
  expectedUsdc: number,
): Promise<{ verified: boolean; reason?: string }> {
  const rpc =
    chain === "base"
      ? process.env.BASE_RPC_URL ?? "https://mainnet.base.org"
      : process.env.ETH_RPC_URL ?? "https://eth.llamarpc.com";

  const usdcContracts: Record<string, string> = {
    base: "0x833589fCD6eDb6E08f4c7C32D6f7b9cD5eDbAeFc",
    ethereum: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  };

  const res = await fetch(rpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_getTransactionReceipt",
      params: [txHash.startsWith("0x") ? txHash : `0x${txHash}`],
    }),
  });
  const json = await res.json();
  const receipt = json.result;
  if (!receipt) return { verified: false, reason: "Transaction not found" };

  const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const walletPadded = "0x" + wallet.toLowerCase().replace("0x", "").padStart(64, "0");
  const expectedAmount = BigInt(expectedUsdc) * BigInt(10 ** USDC_DECIMALS);
  const usdc = usdcContracts[chain].toLowerCase();

  for (const log of receipt.logs ?? []) {
    if (
      log.address?.toLowerCase() === usdc &&
      log.topics?.[0] === transferTopic &&
      log.topics?.[2]?.toLowerCase() === walletPadded.toLowerCase()
    ) {
      const amount = BigInt(log.data);
      if (amount >= (expectedAmount * BigInt(99)) / BigInt(100)) {
        return { verified: true };
      }
    }
  }

  return { verified: false, reason: "USDC transfer to wallet not found" };
}

async function verifyTron(
  txHash: string,
  wallet: string,
  expectedUsdc: number,
): Promise<{ verified: boolean; reason?: string }> {
  const apiKey = process.env.TRON_API_KEY ?? "";
  const headers: Record<string, string> = {};
  if (apiKey) headers["TRON-PRO-API-KEY"] = apiKey;

  const res = await fetch(
    `https://api.trongrid.io/v1/transactions/${txHash}`,
    { headers },
  );
  const json = await res.json();
  const data = json.data?.[0];
  if (!data) return { verified: false, reason: "Transaction not found" };

  const contracts = data.raw_data?.contract ?? [];
  for (const c of contracts) {
    const param = c.parameter?.value;
    if (param?.to_address || param?.owner_address) {
      const toAddr = param.to_address ?? "";
      if (toAddr.includes(wallet.replace("T", "")) || toAddr === wallet) {
        const amount = Number(param.amount ?? 0);
        const expected = expectedUsdc * 10 ** USDC_DECIMALS;
        if (amount >= expected * 0.99) return { verified: true };
      }
    }
  }

  return { verified: false, reason: "USDC transfer to wallet not found" };
}

export async function processPendingPayments() {
  const db = getDb();
  const pending = await db.query.paymentIntents.findMany({
    where: eq(schema.paymentIntents.status, "submitted"),
  });

  const results: { id: string; status: string }[] = [];

  for (const intent of pending) {
    if (!intent.txHash) continue;

    const thirtyMinAgo = Date.now() - 30 * 60 * 1000;
    if (intent.createdAt.getTime() < thirtyMinAgo) {
      await db
        .update(schema.paymentIntents)
        .set({ status: "pending_review" })
        .where(eq(schema.paymentIntents.id, intent.id));
      results.push({ id: intent.id, status: "pending_review" });
      continue;
    }

    const result = await verifyPaymentOnChain(
      intent.chain,
      intent.txHash,
      intent.amountUsdc,
    );

    if (result.verified) {
      await db
        .update(schema.paymentIntents)
        .set({ status: "verified", verifiedAt: new Date() })
        .where(eq(schema.paymentIntents.id, intent.id));
      results.push({ id: intent.id, status: "verified" });
    }
  }

  return results;
}
