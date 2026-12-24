// players.json bundled for the website (the CLI scripts read it from disk instead).
import data from "../data/players.json";
import type { PlayerSeason } from "./stats/aggregate.ts";

export const players = data as unknown as PlayerSeason[];
