// Partial types for StatsBomb open data. Only the fields Scout uses are typed.
// Full spec: https://github.com/statsbomb/open-data/tree/master/doc
// Pitch is 120 x 80. x = 0 is your own goal line, x = 120 is the opponent's.

export type Ref = { id: number; name: string };
export type Point = [x: number, y: number];

export type Match = {
  match_id: number;
  match_date: string;
  home_team: { home_team_id: number; home_team_name: string };
  away_team: { away_team_id: number; away_team_name: string };
  home_score: number;
  away_score: number;
};

// One row per player per match. "to" is null if they were on until the final whistle.
export type LineupPosition = {
  position: string;
  from: string; // "MM:SS" match clock, e.g. "64:10"
  to: string | null;
  from_period: number;
  to_period: number | null;
};

export type LineupPlayer = {
  player_id: number;
  player_name: string;
  player_nickname: string | null;
  country: Ref;
  positions: LineupPosition[]; // empty = unused sub
};

export type Lineup = { team_id: number; team_name: string; lineup: LineupPlayer[] };

// An outcome is MISSING when the action succeeded (e.g. a completed pass has no pass.outcome).
export type Event = {
  id: string;
  period: number; // 1, 2 = halves; 3, 4 = extra time; 5 = penalty shootout
  minute: number;
  second: number;
  type: Ref; // "Pass", "Shot", "Carry", "Pressure", "Interception", "Duel", "Dribble", "Half End", ...
  team: Ref;
  player?: Ref;
  position?: Ref;
  location?: Point;
  pass?: {
    recipient?: Ref;
    end_location: Point;
    outcome?: Ref; // missing = completed
    shot_assist?: boolean; // led directly to a shot = "key pass"
    goal_assist?: boolean;
    type?: Ref; // "Corner", "Free Kick", "Throw-in", "Kick Off", ...
  };
  shot?: { statsbomb_xg: number; outcome: Ref; type: Ref }; // outcome.name "Goal" = scored
  carry?: { end_location: Point };
  dribble?: { outcome: Ref }; // "Complete" | "Incomplete"
  duel?: { type: Ref; outcome?: Ref }; // type.name "Tackle"
};
