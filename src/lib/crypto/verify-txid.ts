if (typeof window !== "undefined") {
  throw new Error("verify-txid.ts must only run on the server");
}

import crypto from "node:crypto";

// Hardcoded official USDT smart contracts (ZERO client override allowed)
export const OFFICIAL_TRC20_USDT_BASE58 = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
export const OFFICIAL_TRC20_USDT_HEX41 = "41a614f803b6fd780986a42c78ec9c7f77e6ded13c";
export const OFFICIAL_TRC20_USDT_HEX20 = "a614f803b6fd780986a42c78ec9c7f77e6ded13c";
export const TRC20_USDT_DECIMALS = 6;

export const OFFICIAL_BEP20_USDT_CONTRACT =
  "0x55d398326f99059ff775485246999027b3197955";
export const BEP20_USDT_DECIMALS = 18;

// Keccak-256 hash of Transfer(address,address,uint256)
const TRANSFER_TOPIC0_HEX =
  "ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

const MAX_TX_AGE_MS = 48 * 60 * 60 * 1000; // 48 hours replay window
const MIN_BSC_CONFIRMATIONS = 3;
const NETWORK_TIMEOUT_MS = 7000;

const BASE58_ALPHABET =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_INDEX = new Map(
  Array.from(BASE58_ALPHABET).map((ch, idx) => [ch, idx])
);

export type AutoUsdtNetwork = "usdt_trc20" | "usdt_bep20";

export type TxVerificationResult =
  | {
      ok: true;
      network: AutoUsdtNetwork;
      normalizedTxid: string;
      amountUsd: number;
      rawUnits: string;
      recipientMatched: string;
      blockNumber: number;
      confirmations: number;
      timestampMs: number;
      onchainPayload: Record<string, unknown>;
    }
  | {
      ok: false;
      retryable: boolean;
      code:
        | "INVALID_TXID_FORMAT"
        | "INVALID_STORE_WALLET"
        | "RPC_UNAVAILABLE"
        | "TX_NOT_FOUND"
        | "TX_UNCONFIRMED"
        | "TX_NEED_CONFIRMATIONS"
        | "TX_FAILED"
        | "TX_EXPIRED_48H"
        | "NO_MATCHING_USDT_TRANSFER";
      confirmations?: number;
      details?: string;
    };

function strip0x(hex: string): string {
  return hex.startsWith("0x") || hex.startsWith("0X") ? hex.slice(2) : hex;
}

export function decodeBase58Check(input: string): Buffer | null {
  const clean = (input || "").trim();
  if (!clean) return null;

  let value = BigInt(0);
  const base58 = BigInt(58);
  for (const ch of clean) {
    const idx = BASE58_INDEX.get(ch);
    if (idx === undefined) return null;
    value = value * base58 + BigInt(idx);
  }

  let leadingZeros = 0;
  for (const ch of clean) {
    if (ch === "1") leadingZeros += 1;
    else break;
  }

  let hex = value === BigInt(0) ? "" : value.toString(16);
  if (hex.length % 2 === 1) hex = `0${hex}`;
  const valueBytes = hex ? Buffer.from(hex, "hex") : Buffer.alloc(0);
  const full = Buffer.concat([Buffer.alloc(leadingZeros), valueBytes]);

  if (full.length !== 25) return null;

  const payload = full.subarray(0, 21);
  const checksum = full.subarray(21);
  const h1 = crypto.createHash("sha256").update(payload).digest();
  const h2 = crypto.createHash("sha256").update(h1).digest();
  const expectedChecksum = h2.subarray(0, 4);

  if (!crypto.timingSafeEqual(checksum, expectedChecksum)) return null;
  return payload;
}

export function tronAddressToHex20(address: string): string | null {
  const clean = (address || "").trim();
  if (!clean) return null;

  // Allow Base58Check T... format
  if (clean.startsWith("T")) {
    const payload = decodeBase58Check(clean);
    if (!payload || payload[0] !== 0x41) return null;
    return payload.subarray(1).toString("hex").toLowerCase();
  }

  // Allow 41-prefixed 42-char hex address
  const noPrefix = strip0x(clean).toLowerCase();
  if (/^41[a-f0-9]{40}$/.test(noPrefix)) {
    return noPrefix.slice(2);
  }
  return null;
}

function normalizeTronLogAddressToHex20(rawAddr: string | undefined): string {
  const noPrefix = strip0x(String(rawAddr || "")).toLowerCase();
  if (noPrefix.length === 42 && noPrefix.startsWith("41")) {
    return noPrefix.slice(2);
  }
  if (noPrefix.length === 40) {
    return noPrefix;
  }
  if (rawAddr && rawAddr.startsWith("T")) {
    return tronAddressToHex20(rawAddr) || "";
  }
  return noPrefix.slice(-40);
}

function pow10BigInt(decimals: number): bigint {
  let result = BigInt(1);
  const ten = BigInt(10);
  for (let i = 0; i < decimals; i += 1) {
    result *= ten;
  }
  return result;
}

function bigintUnitsToUsd(units: bigint, decimals: number): number {
  const zero = BigInt(0);
  if (units <= zero) return 0;
  const divisor = pow10BigInt(decimals);
  const whole = units / divisor;
  const frac = units % divisor;
  const fracStr = frac.toString().padStart(decimals, "0").slice(0, 4);
  const num = Number(`${whole.toString()}.${fracStr}`);
  return Number.isFinite(num) ? Number(num.toFixed(4)) : 0;
}

async function verifyTrc20UsdtTx(
  rawTxid: string,
  expectedRecipientAddress: string
): Promise<TxVerificationResult> {
  const cleanedTxid = strip0x(rawTxid.trim()).toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(cleanedTxid)) {
    return { ok: false, retryable: false, code: "INVALID_TXID_FORMAT" };
  }

  const recipientHex20 = tronAddressToHex20(expectedRecipientAddress);
  const officialUsdtHex20 = tronAddressToHex20(OFFICIAL_TRC20_USDT_BASE58);
  if (!recipientHex20 || officialUsdtHex20 !== OFFICIAL_TRC20_USDT_HEX20) {
    return { ok: false, retryable: false, code: "INVALID_STORE_WALLET" };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const tronApiKey = (process.env.TRONGRID_API_KEY || "").trim();
  if (tronApiKey) {
    headers["TRON-PRO-API-KEY"] = tronApiKey;
  }

  const baseUrl = "https://api.trongrid.io";

  let txData: {
    txID?: string;
    ret?: Array<{ contractRet?: string }>;
    raw_data?: { timestamp?: number };
  } | null = null;

  let txInfo: {
    id?: string;
    blockNumber?: number;
    blockTimeStamp?: number;
    receipt?: { result?: string };
    log?: Array<{
      address?: string;
      topics?: string[];
      data?: string;
    }>;
  } | null = null;

  let nowBlockNum = 0;

  try {
    const [txRes, infoRes, nowRes] = await Promise.all([
      fetch(`${baseUrl}/wallet/gettransactionbyid`, {
        method: "POST",
        headers,
        body: JSON.stringify({ value: cleanedTxid }),
        cache: "no-store",
        signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS),
      }),
      fetch(`${baseUrl}/wallet/gettransactioninfobyid`, {
        method: "POST",
        headers,
        body: JSON.stringify({ value: cleanedTxid }),
        cache: "no-store",
        signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS),
      }),
      fetch(`${baseUrl}/wallet/getnowblock`, {
        method: "POST",
        headers,
        body: JSON.stringify({}),
        cache: "no-store",
        signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS),
      }).catch(() => null),
    ]);

    if (!txRes.ok || !infoRes.ok) {
      return {
        ok: false,
        retryable: true,
        code: "RPC_UNAVAILABLE",
        details: `TronGrid HTTP ${txRes.status}/${infoRes.status}`,
      };
    }

    txData = await txRes.json();
    txInfo = await infoRes.json();

    if (nowRes && nowRes.ok) {
      const nowJson = (await nowRes.json().catch(() => null)) as {
        block_header?: { raw_data?: { number?: number } };
      } | null;
      nowBlockNum = Number(nowJson?.block_header?.raw_data?.number || 0);
    }
  } catch (err) {
    return {
      ok: false,
      retryable: true,
      code: "RPC_UNAVAILABLE",
      details: (err as Error)?.message,
    };
  }

  if (!txData?.txID && !txInfo?.id) {
    return { ok: false, retryable: true, code: "TX_NOT_FOUND" };
  }

  const contractRet = txData?.ret?.[0]?.contractRet;
  if (contractRet && contractRet !== "SUCCESS") {
    return {
      ok: false,
      retryable: false,
      code: "TX_FAILED",
      details: contractRet,
    };
  }

  if (!txInfo?.blockNumber) {
    return { ok: false, retryable: true, code: "TX_UNCONFIRMED" };
  }

  if (txInfo.receipt?.result && txInfo.receipt.result !== "SUCCESS") {
    return {
      ok: false,
      retryable: false,
      code: "TX_FAILED",
      details: txInfo.receipt.result,
    };
  }

  const confirmations =
    nowBlockNum > 0 && nowBlockNum >= txInfo.blockNumber
      ? nowBlockNum - txInfo.blockNumber + 1
      : 1;

  const blockTimeMs = Number(
    txInfo.blockTimeStamp || txData?.raw_data?.timestamp || 0
  );
  if (!blockTimeMs || blockTimeMs > Date.now() + 10 * 60 * 1000) {
    return { ok: false, retryable: true, code: "TX_UNCONFIRMED" };
  }

  if (Date.now() - blockTimeMs > MAX_TX_AGE_MS) {
    return { ok: false, retryable: false, code: "TX_EXPIRED_48H" };
  }

  const zero = BigInt(0);
  let matchedUnits = zero;
  const matchedLogs: Array<{ to: string; units: string }> = [];

  for (const log of txInfo.log || []) {
    const contractHex20 = normalizeTronLogAddressToHex20(log.address);
    if (contractHex20 !== OFFICIAL_TRC20_USDT_HEX20) continue;

    if (!Array.isArray(log.topics) || log.topics.length < 3) continue;
    const topic0 = strip0x(String(log.topics[0])).toLowerCase();
    if (topic0 !== TRANSFER_TOPIC0_HEX) continue;

    const toTopicHex = strip0x(String(log.topics[2])).toLowerCase();
    if (toTopicHex.length < 40) continue;
    const toHex20 = toTopicHex.slice(-40);
    if (toHex20 !== recipientHex20) continue;

    const dataHex = strip0x(String(log.data || "0"));
    if (!/^[a-f0-9]+$/i.test(dataHex)) continue;
    const units = BigInt(`0x${dataHex}`);
    if (units > zero) {
      matchedUnits += units;
      matchedLogs.push({ to: expectedRecipientAddress, units: units.toString() });
    }
  }

  if (matchedUnits <= zero) {
    return { ok: false, retryable: false, code: "NO_MATCHING_USDT_TRANSFER" };
  }

  const amountUsd = bigintUnitsToUsd(matchedUnits, TRC20_USDT_DECIMALS);
  if (amountUsd <= 0) {
    return { ok: false, retryable: false, code: "NO_MATCHING_USDT_TRANSFER" };
  }

  return {
    ok: true,
    network: "usdt_trc20",
    normalizedTxid: cleanedTxid,
    amountUsd,
    rawUnits: matchedUnits.toString(),
    recipientMatched: expectedRecipientAddress,
    blockNumber: Number(txInfo.blockNumber),
    confirmations,
    timestampMs: blockTimeMs,
    onchainPayload: {
      network: "TRC20",
      contract: OFFICIAL_TRC20_USDT_BASE58,
      blockNumber: txInfo.blockNumber,
      confirmations,
      blockTimeStamp: blockTimeMs,
      matchedUnits: matchedUnits.toString(),
      matchedLogs,
    },
  };
}

async function callBscJsonRpc<T>(method: string, params: unknown[]): Promise<T | null> {
  const endpoints = [
    (process.env.BSC_RPC_URL || "").trim(),
    "https://bsc-dataseed.binance.org",
    "https://bsc-dataseed1.defibit.io",
    "https://bsc-dataseed1.ninicoin.io",
  ].filter(Boolean);

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method,
          params,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS),
      });
      if (!res.ok) continue;

      const json = (await res.json().catch(() => null)) as {
        result?: T;
        error?: { message?: string };
      } | null;

      if (json && !json.error && json.result !== undefined) {
        return json.result;
      }
    } catch {
      // try next fallback RPC endpoint
    }
  }
  return null;
}

async function verifyBep20UsdtTx(
  rawTxid: string,
  expectedRecipientAddress: string
): Promise<TxVerificationResult> {
  const trimmed = rawTxid.trim();
  if (!/^(?:0x)?[a-f0-9]{64}$/i.test(trimmed)) {
    return { ok: false, retryable: false, code: "INVALID_TXID_FORMAT" };
  }
  const normalizedTxid = `0x${strip0x(trimmed).toLowerCase()}`;

  const cleanRecipient = expectedRecipientAddress.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(cleanRecipient)) {
    return { ok: false, retryable: false, code: "INVALID_STORE_WALLET" };
  }

  interface EthReceipt {
    status?: string;
    blockNumber?: string;
    logs?: Array<{
      address?: string;
      topics?: string[];
      data?: string;
    }>;
  }

  const [receipt, latestBlockHex] = await Promise.all([
    callBscJsonRpc<EthReceipt | null>("eth_getTransactionReceipt", [normalizedTxid]),
    callBscJsonRpc<string | null>("eth_blockNumber", []),
  ]);

  if (latestBlockHex === null && receipt === null) {
    return { ok: false, retryable: true, code: "RPC_UNAVAILABLE" };
  }

  if (!receipt || !receipt.blockNumber) {
    return { ok: false, retryable: true, code: "TX_UNCONFIRMED" };
  }

  if (receipt.status !== "0x1") {
    return {
      ok: false,
      retryable: false,
      code: "TX_FAILED",
      details: receipt.status,
    };
  }

  const txBlock = BigInt(receipt.blockNumber);
  const latestBlock = latestBlockHex ? BigInt(latestBlockHex) : txBlock;
  const confirmations =
    latestBlock >= txBlock ? Number(latestBlock - txBlock) + 1 : 0;

  if (confirmations < MIN_BSC_CONFIRMATIONS) {
    return {
      ok: false,
      retryable: true,
      code: "TX_NEED_CONFIRMATIONS",
      confirmations,
    };
  }

  const blockData = await callBscJsonRpc<{ timestamp?: string } | null>(
    "eth_getBlockByNumber",
    [receipt.blockNumber, false]
  );

  if (!blockData?.timestamp) {
    return { ok: false, retryable: true, code: "RPC_UNAVAILABLE" };
  }

  const blockTimeMs = Number(BigInt(blockData.timestamp)) * 1000;
  if (!blockTimeMs || blockTimeMs > Date.now() + 10 * 60 * 1000) {
    return { ok: false, retryable: true, code: "TX_UNCONFIRMED" };
  }

  if (Date.now() - blockTimeMs > MAX_TX_AGE_MS) {
    return { ok: false, retryable: false, code: "TX_EXPIRED_48H" };
  }

  const zero = BigInt(0);
  let matchedUnits = zero;
  const matchedLogs: Array<{ to: string; units: string }> = [];

  for (const log of receipt.logs || []) {
    const contractAddr = String(log.address || "").toLowerCase();
    if (contractAddr !== OFFICIAL_BEP20_USDT_CONTRACT) continue;

    if (!Array.isArray(log.topics) || log.topics.length < 3) continue;
    const topic0 = strip0x(String(log.topics[0])).toLowerCase();
    if (topic0 !== TRANSFER_TOPIC0_HEX) continue;

    const toTopicHex = strip0x(String(log.topics[2])).toLowerCase();
    if (toTopicHex.length < 40) continue;
    const toAddr = `0x${toTopicHex.slice(-40)}`;
    if (toAddr !== cleanRecipient) continue;

    const dataHex = strip0x(String(log.data || "0"));
    if (!/^[a-f0-9]+$/i.test(dataHex)) continue;
    const units = BigInt(`0x${dataHex}`);
    if (units > zero) {
      matchedUnits += units;
      matchedLogs.push({ to: cleanRecipient, units: units.toString() });
    }
  }

  if (matchedUnits <= zero) {
    return { ok: false, retryable: false, code: "NO_MATCHING_USDT_TRANSFER" };
  }

  const amountUsd = bigintUnitsToUsd(matchedUnits, BEP20_USDT_DECIMALS);
  if (amountUsd <= 0) {
    return { ok: false, retryable: false, code: "NO_MATCHING_USDT_TRANSFER" };
  }

  return {
    ok: true,
    network: "usdt_bep20",
    normalizedTxid,
    amountUsd,
    rawUnits: matchedUnits.toString(),
    recipientMatched: cleanRecipient,
    blockNumber: Number(txBlock),
    confirmations,
    timestampMs: blockTimeMs,
    onchainPayload: {
      network: "BEP20",
      contract: OFFICIAL_BEP20_USDT_CONTRACT,
      blockNumber: Number(txBlock),
      confirmations,
      blockTimeStamp: blockTimeMs,
      matchedUnits: matchedUnits.toString(),
      matchedLogs,
    },
  };
}

export async function verifyUsdtDepositTx(params: {
  network: AutoUsdtNetwork;
  txid: string;
  expectedRecipientAddress: string;
}): Promise<TxVerificationResult> {
  if (params.network === "usdt_trc20") {
    return verifyTrc20UsdtTx(params.txid, params.expectedRecipientAddress);
  }
  return verifyBep20UsdtTx(params.txid, params.expectedRecipientAddress);
}
