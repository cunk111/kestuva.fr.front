import type { Theme } from "../src/features/landing/theme/theme"

export type FallbackCapture = {
	theme: Theme
	timeZone: string
	// The moment the page opens at: its Theme and its sky follow from it (plan 002, D15).
	instant: string
}

export const FALLBACK_CAPTURES: readonly FallbackCapture[] = [
	// The calibration moment of the island's north: the starting view shows the hut front (D2).
	{ theme: "Day", timeZone: "Europe/Paris", instant: "2027-03-20T13:00:00Z" },
	// Ten minutes after the sunset of the same day, at about 19:00 in Paris.
	{ theme: "Dusk", timeZone: "Europe/Paris", instant: "2027-03-20T18:10:00Z" },
	// 23:00 in Paris, four days after a new moon: a waxing crescent lit on about a fifth of its disc.
	{ theme: "Night", timeZone: "Europe/Paris", instant: "2027-03-12T22:00:00Z" },
]
