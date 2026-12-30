import { describe, expect, it } from "vitest";
import { createBoardState, rollAndMove, calculateRent } from "../src/board/engine.js";
describe("board engine foundation",()=>{
 it("creates a 40-space game state for 2–8 unique players",()=>{
  const state=createBoardState(["a","b"]); expect(state.players).toHaveLength(2); expect(Object.keys(state.properties)).toHaveLength(28);
  expect(()=>createBoardState(["a"])).toThrow(/2–8/);
 });
 it("pays GO salary when movement crosses the board boundary",()=>{
  const state=createBoardState(["a","b"]); state.players[0]!.position=38;
  const moved=rollAndMove(state,"a",[1,2]); expect(moved.result.to).toBe(1); expect(moved.result.passedGo).toBe(true);
  expect(moved.state.players[0]!.balance).toBe(1700);
 });
 it("rejects out-of-turn and invalid dice",()=>{
  const state=createBoardState(["a","b"]); expect(()=>rollAndMove(state,"b",[2,3])).toThrow(/turn/);
  expect(()=>rollAndMove(state,"a",[0,7])).toThrow(/Dice/);
 });
 it("doubles base rent for a complete colour group and handles railroad tiers",()=>{
  const state=createBoardState(["a","b"]); state.properties[1]!.ownerDiscordId="a"; state.properties[3]!.ownerDiscordId="a";
  expect(calculateRent(1,state)).toBe(4);
  state.properties[5]!.ownerDiscordId="a"; state.properties[15]!.ownerDiscordId="a";
  expect(calculateRent(5,state)).toBe(50);
 });
});
