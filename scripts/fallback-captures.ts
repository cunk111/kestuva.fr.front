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

// These seeds put a small cloud on the right of the picture, where it shows on the portrait pictures
// too: about 6° from the middle by Day and at Night, as close to the moon as its drift allows, and 4°
// at Dusk. If the page ever draws more random numbers before its cloud, the cloud moves: look at the
// pictures after each run.
const SEED = 20740
const DUSK_SEED = 27355

// The seaplane is moored after 25.5 seconds. Three quarters of the drift of the cloud bring it to the
// left end of its swing: earlier, it would be out of the portrait picture, as it keeps clear of the
// sun.
const DUSK_SECONDS = 75

export const FALLBACK_CAPTURES: readonly FallbackCapture[] = [
	// The calibration moment of the island's north: the starting view shows the hut front (D2).
	{
		theme: "Day",
		timeZone: "Europe/Paris",
		instant: "2027-03-20T13:00:00Z",
		seed: SEED,
		sceneSeconds: 0,
	},
	// Ten minutes after the sunset of the longest day, at about 21:58 in Paris. In March, the seaplane
	// at its dock would be out of the portrait picture (plan 004, D11).
	{
		theme: "Dusk",
		timeZone: "Europe/Paris",
		instant: "2027-06-21T20:08:00Z",
		seed: DUSK_SEED,
		sceneSeconds: DUSK_SECONDS,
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
