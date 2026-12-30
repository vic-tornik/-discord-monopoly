import { BOARD, GO_SALARY } from "./board-data.js";
import type { BoardState, RollResult, PropertyState } from "./types.js";
export function createBoardState(discordIds: string[], startingCash = 1500): BoardState {
  if (discordIds.length < 2 || discordIds.length > 8) throw new Error("A board game requires 2–8 players.");
  if (new Set(discordIds).size !== discordIds.length) throw new Error("Player IDs must be unique.");
  return {
    version: 1, currentPlayerIndex: 0, turn: 1, lastRoll: null,
    players: discordIds.map(discordId => ({discordId,position:0,balance:startingCash,inJail:false,jailTurns:0})),
    properties: Object.fromEntries(BOARD.filter(s => ["PROPERTY","RAILROAD","UTILITY"].includes(s.type))
      .map(s => [s.id,{ownerDiscordId:null,houses:0,hotel:false,mortgaged:false} satisfies PropertyState]))
  };
}
export function rollAndMove(state: BoardState, discordId: string, dice: [number,number]): {state:BoardState; result:RollResult} {
  if (dice.some(d => !Number.isInteger(d) || d < 1 || d > 6)) throw new Error("Dice values must be integers from 1 to 6.");
  const player = state.players[state.currentPlayerIndex];
  if (!player || player.discordId !== discordId) throw new Error("It is not this player's turn.");
  if (player.inJail) throw new Error("Player is in jail; resolve jail status before moving.");
  const total=dice[0]+dice[1], from=player.position, raw=from+total, to=raw%40, passedGo=raw>=40;
  const next:BoardState={...state,players:state.players.map(p=>p.discordId===discordId?{...p,position:to,balance:p.balance+(passedGo?GO_SALARY:0)}:p),lastRoll:dice};
  const landedOn=BOARD[to]!;
  if (landedOn.type==="GO_TO_JAIL") next.players=next.players.map(p=>p.discordId===discordId?{...p,position:10,inJail:true,jailTurns:0}:p);
  return {state:next,result:{dice,total,from,to:landedOn.type==="GO_TO_JAIL"?10:to,passedGo,doubles:dice[0]===dice[1],landedOn,balanceAfterGo:next.players[state.currentPlayerIndex]!.balance}};
}
export function calculateRent(spaceId:number,state:BoardState,diceTotal?:number):number {
  const space=BOARD[spaceId], property=state.properties[spaceId];
  if (!space || !property || !property.ownerDiscordId || property.mortgaged) return 0;
  if (space.type==="PROPERTY") {
    if (property.hotel) return (space.baseRent??0)*50;
    if (property.houses>0) return Math.round((space.baseRent??0)*Math.pow(5,property.houses));
    const monopoly=BOARD.filter(s=>s.colorGroup===space.colorGroup).every(s=>state.properties[s.id]?.ownerDiscordId===property.ownerDiscordId);
    return (space.baseRent??0)*(monopoly?2:1);
  }
  if (space.type==="RAILROAD") {
    const count=Object.entries(state.properties).filter(([id,p])=>BOARD[Number(id)]?.type==="RAILROAD"&&p.ownerDiscordId===property.ownerDiscordId&&!p.mortgaged).length;
    return 25*Math.pow(2,Math.max(0,count-1));
  }
  if (space.type==="UTILITY") {
    const count=Object.entries(state.properties).filter(([id,p])=>BOARD[Number(id)]?.type==="UTILITY"&&p.ownerDiscordId===property.ownerDiscordId&&!p.mortgaged).length;
    return (diceTotal??0)*(count===2?10:4);
  }
  return 0;
}
