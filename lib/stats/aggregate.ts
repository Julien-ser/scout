// YOUR FILE. Fill in each TODO, then run `npm test` until everything passes.
// Exercise order and hints: EXERCISES.md
import { match } from "node:assert";
import type { Event, LineupPlayer } from "../statsbomb/types.ts";

export type Counts = {
  passes: number;
  passesCompleted: number;
  progressivePasses: number;
  keyPasses: number;
  shots: number;
  goals: number;
  xg: number;
  dribblesCompleted: number;
  tackles: number;
  interceptions: number;
  pressures: number;
};

export type PlayerSeason = {
  playerId: number;
  name: string;
  country: string;
  positions: string[]; // every position played, most-played first
  matches: number;
  minutes: number;
  totals: Counts;
  per90: Counts;
  passCompletionPct: number; // 0-100
};

export const emptyCounts = (): Counts => ({
  passes: 0,
  passesCompleted: 0,
  progressivePasses: 0,
  keyPasses: 0,
  shots: 0,
  goals: 0,
  xg: 0,
  dribblesCompleted: 0,
  tackles: 0,
  interceptions: 0,
  pressures: 0,
});

// Ex 1. "64:10" -> 64.1667 (minutes, as a decimal)
export function parseClock(clock: string): number {
  const clk: string[] = clock.split(":");
  const minute: number = Number(clk[0]);
  const dec: number = Number(clk[1])/60;
  return minute + dec;
  //throw new Error("TODO: parseClock");
}

// Ex 2. Minutes on the pitch in one match. A null `to` means "until the match ended".
export function minutesPlayed(player: LineupPlayer, matchEndMinute: number): number {
  let sum = 0;
  if(player.positions.length == 0){
    return sum;
  }
  for(let i = 0; i < player.positions.length; i++){
    const entry = player.positions[i].from;
    const dep = player.positions[i].to;
    if(dep != null){
      sum += parseClock(dep) - parseClock(entry);
    }
    else{ 
      sum += matchEndMinute - parseClock(entry);
    }
  //throw new Error("TODO: minutesPlayed");
  }
  return sum;
}

// Ex 3. When did the match end? Use the last "Half End" event (ignore period 5, the shootout).
export function matchEndMinute(events: Event[]): number {
  let latest_end = 0;
  let latest_ev = 0;
  for(let i = 0; i < events.length; i++){
    if(events[i].type.name == "Half End" && events[i].period > latest_ev && events[i].period != 5){
      latest_ev = events[i].period;
      latest_end = events[i].minute + (events[i].second/60); 
    }
  }
  return latest_end;
}

// Ex 4. A pass is progressive if it is completed and moves the ball at least 10 units
// closer to the opponent's goal line (x = 120). Set pieces (pass.type present) don't count.
export function isProgressivePass(e: Event): boolean {
  const ac = e.pass;
  if(!ac || !e.location || !ac.end_location){
    return false;
  }
  const x1: number = e.location[0];
  const x2: number = ac.end_location[0];
  if((x2 - x1) >= 10){
    if(ac.type){
      return false;
    }
    else if(ac.outcome){
      //if(ac.outcome.name == "Incomplete"){
      return false;
      //}
    }
    return true;
  }
  return false;
}

// Ex 5. Count every player's actions in one match. Key = player id.
// Skip events with no player, and skip the penalty shootout (period 5): it isn't open play.
export function countActions(events: Event[]): Map<number, Counts> {
  const actions = new Map<number, Counts>();
  for (const e of events){
    if(!e.player || e.period == 5) continue;
    const c = actions.get(e.player.id) ?? emptyCounts();
    actions.set(e.player.id, c);
    if (e.pass) {
      c.passes++;
      if (!e.pass.outcome) c.passesCompleted++;
      if (isProgressivePass(e)) c.progressivePasses++;
      if (e.pass.shot_assist || e.pass.goal_assist) c.keyPasses++;
    }
    if (e.shot){
      c.shots++;
      c.xg += e.shot.statsbomb_xg;
      if (e.shot.outcome.name === "Goal") c.goals++;
    }
    if (e.dribble?.outcome.name === "Complete") c.dribblesCompleted++;
    if (e.duel?.type.name === "Tackle") c.tackles++;
    if (e.type.name === "Interception") c.interceptions++;
    if (e.type.name === "Pressure") c.pressures++;
  }
  return actions
}

// Ex 6. Totals scaled to a 90-minute game. Return all zeros if minutes is 0.
export function per90(totals: Counts, minutes: number): Counts {
  const c = emptyCounts();
  if (minutes === 0){
    return c;
  }
  for(const k of Object.keys(c) as (keyof Counts)[]){
    c[k] = (totals[k] * 90) / minutes;
  }
  return c;
  //throw new Error("TODO: per90");
}
