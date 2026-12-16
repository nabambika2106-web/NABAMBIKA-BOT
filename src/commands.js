
const commands = new Map();
const settings = new Map();

let ownerNumber = process.env.OWNER_NUMBER || "";

export function registerCommand(name, handler, options = {}) {
  if (!name || typeof handler !== "function") {
    throw new Error("Invalid command registration");
  }

  const key = name.toLowerCase();

  commands.set(key, {
    name: key,
    handler,
    ownerOnly: options.ownerOnly ?? false,
    description: options.description ?? "",
  });

  if (!settings.has(key)) {
    settings.set(key, true);
  }
}

export function listCommands() {
  return [...commands.values()].map((command) => ({
    name: command.name,
    ownerOnly: command.ownerOnly,
    description: command.description,
    enabled: settings.get(command.name) ?? true,
  }));
}

export function getCommandSettings() {
  return Object.fromEntries(settings);
}

export function setCommandEnabled(name, enabled) {
  const key = name.toLowerCase();

  if (!commands.has(key)) return false;

  settings.set(key, Boolean(enabled));
  return true;
}

export function setOwnerNumber(number) {
  const clean = String(number).replace(/\D/g, "");

  if (clean.length < 10 || clean.length > 15) {
    throw new Error("Invalid owner number");
  }

  ownerNumber = clean;
}

export function getOwnerNumber() {
  return ownerNumber;
}
