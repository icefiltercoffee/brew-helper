/**
 * Ice as a heat balance. Coffee cooling to serving temperature gives up the heat that melts the ice,
 * and that meltwater is part of the drink. Every iced plan and every iced library recipe goes through here.
 *
 * Working assumptions, not measurements: coffee reaches the server near 80°C, the bed keeps 2 g of water
 * per gram of coffee, and the ice starts at 0°C. The server's own heat is ignored.
 */
const SERVER_C = 80, SERVE_C = 5, MELT_CAL_PER_G = 80, HELD_PER_G = 2;
const MELT_SHARE = (SERVER_C - SERVE_C) / (MELT_CAL_PER_G + SERVE_C);
const up5 = (n: number) => Math.ceil(n / 5 - 1e-9) * 5;

export interface Chill {
  water: number;       // hot water to pour, g
  ice: number;         // ice needed, g
  drink: number;       // coffee plus meltwater, g
  asHotRatio: number;  // the hot brew ratio with the same strength
  serveC: number;
}

/** Ice needed to bring a known brew down to serving temperature, and what that does to its strength. */
export function chill(dose: number, water: number): Chill {
  const coffee = Math.max(0, water - HELD_PER_G * dose), melted = coffee * MELT_SHARE;
  return {
    water, ice: up5(melted), drink: Math.round(coffee + melted),
    asHotRatio: +((coffee + melted) / dose + HELD_PER_G).toFixed(1), serveC: SERVE_C,
  };
}

/** Hot water and ice that land on the strength of a hot brew at `ratio`, meltwater included. */
export function icedPlan(dose: number, ratio: number): Chill {
  return chill(dose, up5(((ratio - HELD_PER_G) / (1 + MELT_SHARE) + HELD_PER_G) * dose));
}

/** Where a brew ends up when all of a given amount of ice melts into it. */
export function chilledTo(dose: number, water: number, ice: number): number {
  const coffee = Math.max(0, water - HELD_PER_G * dose);
  return Math.max(0, Math.round((coffee * SERVER_C - ice * MELT_CAL_PER_G) / (coffee + ice)));
}
