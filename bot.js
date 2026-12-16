
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
} from "@whiskeysockets/baileys";

import { setOwnerNumber } from "./commands.js";

const SESSION_PATH = "./sessions/nabambika";

let socket = null;
let status = "disconnected";
let ownerNumber = "";
let pairingPromise = null;

export async function startBot() {
  if (socket) return;

  const { state, saveCreds } =
    await useMultiFileAuthState(SESSION_PATH);

  status = "connecting";

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    browser: ["NABAMBIKA", "Chrome", "1.0.0"],
  });

  socket = sock;

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === "open") {
      status = "connected";
    }

    if (connection === "close") {
      status = "disconnected";

      if (socket === sock) {
        socket = null;
      }

      const code =
        lastDisconnect?.error?.output?.statusCode;

      if (code === DisconnectReason.loggedOut) {
        console.log("WhatsApp logged out.");
      }
    }
  });
}

export async function requestPairing(phone) {
  const number = String(phone).replace(/\D/g, "");

  if (number.length < 10 || number.length > 15) {
    throw new Error("Invalid phone number");
  }

  if (pairingPromise) {
    throw new Error("Pairing request already in progress");
  }

  pairingPromise = (async () => {
    await startBot();

    if (!socket) {
      throw new Error("WhatsApp socket unavailable");
    }

    if (status === "connected") {
      throw new Error("WhatsApp already connected");
    }

    if (socket.authState.creds.registered) {
      throw new Error("WhatsApp already registered");
    }

    const code = await socket.requestPairingCode(number);

    ownerNumber = number;
    setOwnerNumber(number);

    return code;
  })();

  try {
    return await pairingPromise;
  } finally {
    pairingPromise = null;
  }
}

export function getBotStatus() {
  return {
    status,
    connected: status === "connected",
    ownerConfigured: Boolean(ownerNumber),
  };
}

export async function disconnectBot() {
  const current = socket;

  socket = null;
  status = "disconnected";

  if (current) {
    await current.logout();
  }

  return { status: "disconnected" };
}
