import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  type WASocket,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import QRCode from "qrcode";
import { pino } from "pino";
import { readdir, rm } from "node:fs/promises";
import path from "node:path";

const AUTH_DIR = process.env.AUTH_DIR ?? "./auth_info";
const logger = pino({ level: process.env.LOG_LEVEL ?? "warn" });

let sock: WASocket | null = null;
let latestQrDataUrl: string | null = null;
let connected = false;
let resetting = false;

export interface ConnectionStatus {
  connected: boolean;
  qr: string | null;
}

export function getStatus(): ConnectionStatus {
  return { connected, qr: connected ? null : latestQrDataUrl };
}

async function clearAuthDir(): Promise<void> {
  const entries = await readdir(AUTH_DIR).catch(() => [] as string[]);
  await Promise.all(
    entries.map((entry) => rm(path.join(AUTH_DIR, entry), { recursive: true, force: true })),
  );
}

async function resetSession(): Promise<void> {
  if (resetting) return;
  resetting = true;
  try {
    sock = null;
    connected = false;
    latestQrDataUrl = null;
    await clearAuthDir();
    await startBaileysConnection();
  } finally {
    resetting = false;
  }
}

export async function startBaileysConnection(): Promise<void> {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

  const thisSock = makeWASocket({
    auth: state,
    logger,
    browser: [process.env.BOT_NAME ?? "Felis Clinic ANC", "Chrome", "1.0.0"],
  });
  sock = thisSock;

  thisSock.ev.on("creds.update", saveCreds);

  thisSock.ev.on("connection.update", async (update) => {
    if (sock !== thisSock) return;
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      latestQrDataUrl = await QRCode.toDataURL(qr);
      connected = false;
    }

    if (connection === "open") {
      connected = true;
      latestQrDataUrl = null;
      logger.info("WhatsApp connection open.");
    }

    if (connection === "close") {
      connected = false;
      const statusCode = (lastDisconnect?.error as Boom | undefined)?.output?.statusCode;
      const loggedOut = statusCode === DisconnectReason.loggedOut;
      logger.warn({ statusCode, loggedOut }, "WhatsApp connection closed.");
      (loggedOut ? resetSession() : startBaileysConnection()).catch((err) =>
        logger.error({ err }, "Reconnect/reset failed."),
      );
    }
  });
}

export interface SendResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
}

export async function sendText(jid: string, text: string): Promise<SendResult> {
  if (!sock || !connected) {
    return { success: false, error: "WhatsApp is not connected. Pair a device first (see /status)." };
  }
  try {
    const result = await sock.sendMessage(jid, { text });
    return { success: true, providerMessageId: result?.key.id ?? undefined };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to send message." };
  }
}

export async function logoutAndReset(): Promise<void> {
  const before = sock;
  try {
    await sock?.logout();
  } catch {
  }
  if (sock === before) await resetSession();
}
