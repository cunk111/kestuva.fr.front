import type { Theme } from "../src/features/landing/theme/theme"

export type FallbackCapture = {
	theme: Theme
	timeZone: string
	// The moment the page opens at: its Theme and its sky follow from it (plan 002, D15).
	instant: string
	// Where the random numbers of the page start, which decides where its cloud is (plan 003, D13).
	seed: number
	// How long the scene plays before the picture, in seconds (plan 004, D11).
	sceneSeconds: number
}

// These seeds put a small cloud about 4° to the right of the middle of the picture, where it shows on
// the portrait pictures too, clear of the sun and the moon. The Dusk view starts turned towards the
// sunset, so it needs another one. If the page ever draws more random numbers before its cloud, the
// cloud moves: look at the pictures after each run.
const SEED = 13350
const DUSK_SEED = 38658

export const FALLBACK_CAPTURES: readonly FallbackCapture[] = [
	// The calibration moment of the island's north: the starting view shows the hut front (D2).
	{
		theme: "Day",
		timeZone: "Europe/Paris",
		instant: "2027-03-20T13:00:00Z",
		seed: SEED,
		sceneSeconds: 0,
	},
	// Ten minutes after the sunset of the same day, at about 19:00 in Paris.
	{
		theme: "Dusk",
		timeZone: "Europe/Paris",
		instant: "2027-03-20T18:10:00Z",
		seed: DUSK_SEED,
		sceneSeconds: 0,
	},
	// 23:00 in Paris, four days after a new moon: a waxing crescent lit on about a fifth of its disc.
	{
		theme: "Night",
		timeZone: "Europe/Paris",
		instant: "2027-03-12T22:00:00Z",
		seed: SEED,
		sceneSeconds: 0,
	},
]
