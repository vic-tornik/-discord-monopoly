import { Client, Events, GatewayIntentBits } from "discord.js";
import pino from "pino";
import { env } from "./config/env.js";
import { prisma } from "./database/client.js";
import { handleMonopolyCommand } from "./commands/monopoly.js";
const logger = pino({ level: env.LOG_LEVEL });
const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.once(Events.ClientReady, ready => logger.info({ user: ready.user.tag }, "Discord Monopoly is online"));
client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isChatInputCommand() && interaction.commandName === "monopoly") {
    await handleMonopolyCommand(interaction);
  }
});
client.on(Events.Error, error => logger.error({ error }, "Discord client error"));
async function shutdown() {
  logger.info("Shutting down");
  client.destroy();
  await prisma.$disconnect();
  process.exit(0);
}
process.once("SIGINT", () => { void shutdown(); });
process.once("SIGTERM", () => { void shutdown(); });
await client.login(env.DISCORD_TOKEN);
