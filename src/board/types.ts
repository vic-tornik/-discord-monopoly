export type BoardSpaceType = "GO" | "PROPERTY" | "RAILROAD" | "UTILITY" | "TAX" | "CHANCE" | "COMMUNITY" | "JAIL" | "GO_TO_JAIL" | "FREE_PARKING";
export interface BoardSpace {
  id: number; name: string; type: BoardSpaceType; price?: number; baseRent?: number;
  colorGroup?: string; houseCost?: number; taxAmount?: number;
}
export interface PropertyState { ownerDiscordId: string | null; houses: number; hotel: boolean; mortgaged: boolean }
export interface BoardPlayerState { discordId: string; position: number; balance: number; inJail: boolean; jailTurns: number }
export interface BoardState {
  version: 1; currentPlayerIndex: number; turn: number;
  players: BoardPlayerState[]; properties: Record<number, PropertyState>;
  lastRoll: [number, number] | null;
}
export interface RollResult {
  dice: [number, number]; total: number; from: number; to: number;
  passedGo: boolean; doubles: boolean; landedOn: BoardSpace;
  balanceAfterGo: number;
}
