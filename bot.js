
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
} = require("@whiskeysockets/baileys");

const { Boom } = require("@hapi/boom");

let socket = null;
let connectionStatus = "disconnected";
let pairingCode = null;

async function connectWhatsApp(phoneNumber) {
  if (socket) {
    throw new Error("WhatsApp is already connecting or connected");
  }

  const { state, saveCreds } = await useMultiFileAuthState(
    "./sessions/nabambika"
  );

  socket = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    browser: ["NABAMBIKA", "Chrome", "1.0.0"],
  });

  socket.ev.on("creds.update", saveCreds);

  socket.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === "open") {
      connectionStatus = "connected";
      pairingCode = null;
    }

    if (connection === "close") {
      connectionStatus = "disconnected";
      socket = null;
    }
  });

  return {
    status: connectionStatus,
    message: "WhatsApp connection started",
  };
}

function getConnectionStatus() {
  return {
    status: connectionStatus,
    connected: connectionStatus === "connected",
  };
}

async function disconnectWhatsApp() {
  if (socket) {
    await socket.logout();
    socket = null;
  }

  connectionStatus = "disconnected";
  pairingCode = null;

  return { status: "disconnected" };
}

module.exports = {
  connectWhatsApp,
  getConnectionStatus,
  disconnectWhatsApp,
};

