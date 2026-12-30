import { GameMode, GameStatus, CardRuleset } from "@prisma/client";
import { createBoardState } from "../board/engine.js";
import { prisma } from "../database/client.js";
export interface CreateLobbyInput {
  guildId: string; channelId: string; hostDiscordId: string; hostUsername: string;
  mode: GameMode; cardRuleset?: CardRuleset; maxPlayers?: number;
}
export class GameSessionService {
  async createLobby(input: CreateLobbyInput) {
    return prisma.$transaction(async (tx) => {
      await tx.user.upsert({
        where: { discordId: input.hostDiscordId },
        update: { username: input.hostUsername },
        create: { discordId: input.hostDiscordId, username: input.hostUsername }
      });
      return tx.game.create({
        data: {
          guildId: input.guildId, channelId: input.channelId,
          hostDiscordId: input.hostDiscordId, mode: input.mode,
          ...(input.cardRuleset ? { cardRuleset: input.cardRuleset } : {}),
          maxPlayers: input.maxPlayers ?? 8,
          players: { create: { discordId: input.hostDiscordId, seat: 1, isHost: true } }
        },
        include: { players: { include: { user: true }, orderBy: { seat: "asc" } } }
      });
    });
  }
  async findOpenLobby(guildId: string, channelId: string) {
    return prisma.game.findFirst({
      where: { guildId, channelId, status: GameStatus.LOBBY },
      include: { players: { include: { user: true }, orderBy: { seat: "asc" } } },
      orderBy: { createdAt: "desc" }
    });
  }
  async joinLobby(gameId: string, discordId: string, username: string) {
    return prisma.$transaction(async (tx) => {
      const game = await tx.game.findUnique({ where: { id: gameId }, include: { players: true } });
      if (!game || game.status !== GameStatus.LOBBY) throw new Error("This lobby is no longer open.");
      if (game.players.some(p => p.discordId === discordId)) throw new Error("You are already in this lobby.");
      if (game.players.length >= game.maxPlayers) throw new Error("This lobby is full.");
      await tx.user.upsert({ where: { discordId }, update: { username }, create: { discordId, username } });
      const occupied = new Set(game.players.map(p => p.seat));
      let seat = 1;
      while (occupied.has(seat)) seat++;
      await tx.gamePlayer.create({ data: { gameId, discordId, seat } });
      return tx.game.findUniqueOrThrow({
        where: { id: gameId },
        include: { players: { include: { user: true }, orderBy: { seat: "asc" } } }
      });
    });
  }
  async leaveLobby(gameId: string, discordId: string) {
    return prisma.$transaction(async tx => {
      const game = await tx.game.findUnique({ where: { id: gameId }, include: { players: true } });
      if (!game || game.status !== GameStatus.LOBBY) throw new Error("This lobby is no longer open.");
      const player = game.players.find(p => p.discordId === discordId);
      if (!player) throw new Error("You are not in this lobby.");
      if (player.isHost) await tx.game.update({ where: { id: gameId }, data: { status: GameStatus.CANCELLED } });
      else await tx.gamePlayer.delete({ where: { id: player.id } });
      return game;
    });
  }
  async startLobby(gameId: string, discordId: string) {
    return prisma.$transaction(async tx => {
      const game = await tx.game.findUnique({ where: { id: gameId }, include: { players: true } });
      if (!game || game.status !== GameStatus.LOBBY) throw new Error("This lobby is no longer open.");
      if (game.hostDiscordId !== discordId) throw new Error("Only the host can start this game.");
      if (game.players.length < game.minPlayers) throw new Error("At least two players are required.");
      return tx.game.update({
        where: { id: gameId }, data: {
          status: GameStatus.ACTIVE,
          startedAt: new Date(),
          ...(game.mode === GameMode.BOARD
            ? { settings: { boardState: createBoardState(game.players.map(player => player.discordId)) } }
            : {})
        },
        include: { players: { include: { user: true }, orderBy: { seat: "asc" } } }
      });
    });
  }
}
