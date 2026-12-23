import type { Theme } from "./theme"

// What the sky of the Graphic Scene holds: the sun, with its azimuth (degrees from north towards
// east) and the height of its centre (degrees above the horizon), or the moon, with its phase and
// the side its light comes from, as seen by someone facing it (D6).
export type Sky =
	| { kind: "sun"; azimuth: number; height: number }
	| { kind: "moon"; phase: number; litSide: "left" | "right" }

// At Dusk, the centre of the sun sits this far below the horizon, so that only a sliver of the
// disc shows above the sea (AC1.3). T5 draws a disc wide enough for that.
export const DUSK_SUN_HEIGHT = -1.5

// The calibration of D2, which is also the default position of D7.
export const CALIBRATION_TIME_ZONE = "Europe/Paris"
export const CALIBRATION_INSTANT = new Date("2027-03-20T13:00:00Z")

// The thinnest crescent the moon ever shows, as the lit share of its disc (AC2.3, D10).
export const THINNEST_CRESCENT = 0.04

export function resolveSky(
	_now: Date,
	_timeZone: string | undefined,
	_theme: Theme,
	_isChosenByHand: boolean,
): Sky {
	return { kind: "sun", azimuth: Number.NaN, height: Number.NaN }
}
