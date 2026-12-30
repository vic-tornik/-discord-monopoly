import { EmbedBuilder } from "discord.js";
import type { Game, GamePlayer, User } from "@prisma/client";
type Lobby = Game & { players: (GamePlayer & { user: User })[] };
export function buildLobbyEmbed(game: Lobby) {
  const roster = game.players.map(p => "**" + p.seat + ".** <@" + p.discordId + ">" + (p.isHost ? " 👑" : "")).join("\n");
  const mode = game.mode === "BOARD" ? "BOARD GAME" : "CARD GAME · " + (game.cardRuleset ?? "CLASSIC");
  return new EmbedBuilder()
    .setColor(game.mode === "BOARD" ? 0x4f8b73 : 0x8b6bc4)
    .setTitle("♟  MONOPOLY  /  GAME LOBBY")
    .setDescription("A new table is being prepared. Gather your players and get ready to make your move.")
    .addFields(
      { name: "GAME MODE", value: mode, inline: true },
      { name: "PLAYERS", value: game.players.length + "/" + game.maxPlayers, inline: true },
      { name: "STATUS", value: "🟢 Waiting for players", inline: true },
      { name: "LOBBY ROSTER", value: roster || "No players yet" },
      { name: "HOW TO START", value: "The host can start once at least **2 players** have joined. Use the controls below to manage the lobby." }
    )
    .setFooter({ text: "ROOM " + game.id.slice(-6).toUpperCase() + " · DISCORD MONOPOLY" })
    .setTimestamp(game.createdAt);
}
