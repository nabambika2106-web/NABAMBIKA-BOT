
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
} from "@whiskeysockets/baileys";

const SESSION_PATH = "./sessions/nabambika";

let socket = null;
let status = "disconnected";
let qrReady = false;
let ownerNumber = "";

let qrWaiter = null;

export async function startBot() {
  if (socket) return;

  const { state, saveCreds } =
    await useMultiFileAuthState(SESSION_PATH);

  status = "connecting";
  qrReady = false;

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    browser: ["NABAMBIKA", "Chrome", "1.0.0"],
  });

  socket = sock;

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (update) => {
    const { connection, qr, lastDisconnect } = update;

    if (qr) {
      qrReady = true;
      if (qrWaiter) {
        qrWaiter();
        qrWaiter = null;
      }
    }

    if (connection === "open") {
      status = "connected";
    }

    if (connection === "close") {
      status = "disconnected";
      if (socket === sock) socket = null;

      const code =
        lastDisconnect?.error?.output?.statusCode;

      if (code === DisconnectReason.loggedOut) {
        console.log("WhatsApp session logged out.");
      }
    }
  });
}

export async function requestPairing(phone) {
  const number = String(phone).replace(/\D/g, "");

  if (number.length < 10 || number.length > 15) {
    throw new Error("Invalid phone number");
  }

  await startBot();

  if (status === "connected") {
    throw new Error("WhatsApp is already connected");
  }

  if (!qrReady) {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        qrWaiter = null;
        reject(new Error("Pairing is not ready. Try again."));
      }, 20000);

      qrWaiter = () => {
        clearTimeout(timer);
        resolve();
      };
    });
  }

  if (!socket) {
    throw new Error("WhatsApp socket unavailable");
  }

  if (socket.authState.creds.registered) {
    throw new Error("WhatsApp is already registered");
  }

  ownerNumber = number;
  return await socket.requestPairingCode(number);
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
  qrReady = false;
  status = "disconnected";

  if (current) {
    await current.logout();
  }

  return { status: "disconnected" };
}
