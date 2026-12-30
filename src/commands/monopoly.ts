import {
  SlashCommandBuilder, type ChatInputCommandInteraction, ActionRowBuilder,
  ButtonBuilder, ButtonStyle, EmbedBuilder
} from "discord.js";
import { GameMode, CardRuleset } from "@prisma/client";
import { GameSessionService } from "../core/game-session.js";
import { buildLobbyEmbed } from "../ui/lobby-embed.js";
import { prisma } from "../database/client.js";
const sessions = new GameSessionService();
export const monopolyCommand = new SlashCommandBuilder()
  .setName("monopoly").setDescription("Create and manage a Discord Monopoly game")
  .addSubcommand(s => s.setName("create").setDescription("Create a game lobby")
    .addStringOption(o => o.setName("mode").setDescription("Game mode").setRequired(true)
      .addChoices({ name: "Board game", value: "board" }, { name: "Card game", value: "card" }))
    .addStringOption(o => o.setName("card-rules").setDescription("Card ruleset")
      .addChoices({ name: "Classic", value: "classic" }, { name: "Advanced", value: "advanced" })))
  .addSubcommand(s => s.setName("join").setDescription("Join the open lobby in this channel"))
  .addSubcommand(s => s.setName("leave").setDescription("Leave the open lobby in this channel"))
  .addSubcommand(s => s.setName("start").setDescription("Start the lobby (host only)"))
  .addSubcommand(s => s.setName("status").setDescription("Show the current lobby or match"));
export async function handleMonopolyCommand(interaction: ChatInputCommandInteraction) {
  if (!interaction.guildId || !interaction.channelId) {
    await interaction.reply({ content: "Games can only be created inside a server channel.", ephemeral: true });
    return;
  }
  const sub = interaction.options.getSubcommand();
  try {
    if (sub === "create") {
      const mode = interaction.options.getString("mode", true);
      const rules = interaction.options.getString("card-rules") ?? "classic";
      const game = await sessions.createLobby({
        guildId: interaction.guildId, channelId: interaction.channelId,
        hostDiscordId: interaction.user.id, hostUsername: interaction.user.username,
        mode: mode === "board" ? GameMode.BOARD : GameMode.CARD,
        ...(mode === "card" ? { cardRuleset: rules === "advanced" ? CardRuleset.ADVANCED : CardRuleset.CLASSIC } : {})
      });
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("monopoly:join:" + game.id).setLabel("Join game").setStyle(ButtonStyle.Success).setEmoji("🎟️"),
        new ButtonBuilder().setCustomId("monopoly:start:" + game.id).setLabel("Start game").setStyle(ButtonStyle.Primary).setEmoji("🎲"),
        new ButtonBuilder().setCustomId("monopoly:leave:" + game.id).setLabel("Leave").setStyle(ButtonStyle.Secondary)
      );
      const message = await interaction.reply({ embeds: [buildLobbyEmbed(game)], components: [row], fetchReply: true });
      await prisma.game.update({ where: { id: game.id }, data: { messageId: message.id } });
      return;
    }
    const game = await sessions.findOpenLobby(interaction.guildId, interaction.channelId);
    if (!game) {
      await interaction.reply({ content: "No open lobby in this channel. Create one with /monopoly create.", ephemeral: true });
      return;
    }
    if (sub === "join") {
      const updated = await sessions.joinLobby(game.id, interaction.user.id, interaction.user.username);
      await interaction.reply({ content: "You joined the lobby.", ephemeral: true });
      if (game.messageId) {
        const channel = await interaction.client.channels.fetch(game.channelId);
        if (channel?.isTextBased() && "messages" in channel) {
          const msg = await channel.messages.fetch(game.messageId);
          await msg.edit({ embeds: [buildLobbyEmbed(updated)] });
        }
      }
    } else if (sub === "leave") {
      await sessions.leaveLobby(game.id, interaction.user.id);
      await interaction.reply({ content: "You left the lobby. A host leaving cancels the lobby.", ephemeral: true });
    } else if (sub === "start") {
      const started = await sessions.startLobby(game.id, interaction.user.id);
      await interaction.reply({ embeds: [new EmbedBuilder().setColor(0x4f8b73).setTitle("🎲 Game started")
        .setDescription("The " + started.mode.toLowerCase() + " game is now active. The full game engine is the next milestone.")
        .addFields({ name: "Players", value: started.players.map(p => "<@" + p.discordId + ">").join("\n") })] });
    } else {
      await interaction.reply({ embeds: [buildLobbyEmbed(game)], ephemeral: true });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "An unexpected error occurred.";
    if (interaction.replied || interaction.deferred) await interaction.followUp({ content: message, ephemeral: true });
    else await interaction.reply({ content: message, ephemeral: true });
  }
}
