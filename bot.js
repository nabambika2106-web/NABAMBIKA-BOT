
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason
} from "@whiskeysockets/baileys";

const SESSION_PATH = "./sessions/nabambika";

let socket = null;
let status = "disconnected";
let ownerNumber = "";
let qrReady = false;
let qrWaiters = [];

function notifyQRReady() {
  qrReady = true;
  for (const resolve of qrWaiters) resolve();
  qrWaiters = [];
}

function waitForQR(timeout = 20000) {
  if (qrReady) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      qrWaiters = qrWaiters.filter(fn => fn !== done);
      reject(new Error("WhatsApp connection timed out"));
    }, timeout);

    function done() {
      clearTimeout(timer);
      resolve();
    }

    qrWaiters.push(done);
  });
}

export async function startBot() {
  if (socket) return;

  const { state, saveCreds } =
    await useMultiFileAuthState(SESSION_PATH);

  qrReady = false;
  status = "connecting";

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    browser: ["NABAMBIKA", "Chrome", "1.0.0"]
  });

  socket = sock;

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", update => {
    const { connection, qr, lastDisconnect } = update;

    if (qr) notifyQRReady();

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

  if (socket) {
    throw new Error("A WhatsApp connection already exists");
  }

  ownerNumber = number;

  await startBot();
  await waitForQR();

  if (!socket) {
    throw new Error("WhatsApp socket unavailable");
  }

  if (socket.authState.creds.registered) {
    throw new Error("WhatsApp is already registered");
  }

  const code = await socket.requestPairingCode(number);

  return code;
}

export function getBotStatus() {
  return {
    status,
    connected: status === "connected",
    ownerConfigured: Boolean(ownerNumber)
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
