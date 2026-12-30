import { EmbedBuilder, type ButtonInteraction } from "discord.js";
import { GameStatus } from "@prisma/client";
import { GameSessionService } from "../core/game-session.js";
import { prisma } from "../database/client.js";
import { buildLobbyEmbed } from "./lobby-embed.js";
const sessions = new GameSessionService();

export async function handleLobbyButton(interaction: ButtonInteraction) {
  const parts = interaction.customId.split(":");
  if (parts.length !== 3 || parts[0] !== "monopoly") return;
  const action = parts[1];
  const gameId = parts[2];
  if (!action || !gameId) return;
  await interaction.deferReply({ ephemeral: true });
  try {
    if (action === "join") {
      await sessions.joinLobby(gameId, interaction.user.id, interaction.user.username);
      await interaction.editReply("You joined the lobby.");
    } else if (action === "leave") {
      await sessions.leaveLobby(gameId, interaction.user.id);
      await interaction.editReply("You left the lobby. If you were the host, the lobby was cancelled.");
    } else if (action === "start") {
      await sessions.startLobby(gameId, interaction.user.id);
      await interaction.editReply("The match has started.");
    } else {
      await interaction.editReply("Unknown lobby action.");
      return;
    }

    const game = await prisma.game.findUnique({
      where: { id: gameId },
      include: { players: { include: { user: true }, orderBy: { seat: "asc" } } }
    });
    if (!game) return;
    if (game.status === GameStatus.CANCELLED) {
      await interaction.message.edit({
        embeds: [new EmbedBuilder().setColor(0x747474).setTitle("Lobby cancelled").setDescription("The host left the lobby.")],
        components: []
      });
    } else if (game.status === GameStatus.ACTIVE) {
      await interaction.message.edit({
        embeds: [new EmbedBuilder().setColor(0x4f8b73).setTitle("🎲 Game started")
          .setDescription("The " + game.mode.toLowerCase() + " match is active. Game mechanics are being added in the next milestone.")
          .addFields({ name: "Players", value: game.players.map(p => "<@" + p.discordId + ">").join("\n") })],
        components: []
      });
    } else {
      await interaction.message.edit({ embeds: [buildLobbyEmbed(game)] });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "An unexpected error occurred.";
    await interaction.editReply(message);
  }
}
