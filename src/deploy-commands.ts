import { REST, Routes } from "discord.js";
import { env } from "./config/env.js";
import { monopolyCommand } from "./commands/monopoly.js";
const rest = new REST({ version: "10" }).setToken(env.DISCORD_TOKEN);
const body = [monopolyCommand.toJSON()];
if (env.DISCORD_GUILD_ID) {
  await rest.put(Routes.applicationGuildCommands(env.DISCORD_CLIENT_ID, env.DISCORD_GUILD_ID), { body });
  console.log("Registered " + body.length + " command(s) in test guild " + env.DISCORD_GUILD_ID);
} else {
  await rest.put(Routes.applicationCommands(env.DISCORD_CLIENT_ID), { body });
  console.log("Registered " + body.length + " global command(s)");
}
