
const commands = new Map();

function registerCommand(name, handler, options = {}) {
  if (!name || typeof handler !== "function") {
    throw new Error("Invalid command registration");
  }

  commands.set(name.toLowerCase(), {
    name: name.toLowerCase(),
    handler,
    ownerOnly: options.ownerOnly ?? false,
    description: options.description ?? "",
  });
}

function getCommands() {
  return [...commands.values()].map(({ name, ownerOnly, description }) => ({
    name,
    ownerOnly,
    description,
  }));
}

function getCommand(name) {
  return commands.get(name.toLowerCase()) || null;
}

module.exports = {
  registerCommand,
  getCommands,
  getCommand,
};

