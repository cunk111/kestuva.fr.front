import type { Sky } from "./theme/resolve-sky"
import type { Theme } from "./theme/theme"

// A direction in the Graphic Scene: x to the right of the starting view of spec 001, y up, z
// towards the viewer.
export type Direction = readonly [x: number, y: number, z: number]

// Where the body of each Theme (the sun, or the moon at Night) sits as seen from the starting view,
// in degrees: 0 straight ahead, growing to the right (D1).
export const BODY_IN_VIEW: Readonly<Record<Theme, number>> = {
	Day: 0,
	Dusk: 0,
	Night: 0,
}

// How high the moon stands, in degrees: low over the sea, so that the starting view shows it.
export const MOON_HEIGHT = 0

// The light that casts shadows never comes from lower than this, in degrees (D3).
export const LOWEST_LIGHT_HEIGHT = 15

export function startingAngle(_theme: Theme, _sky: Sky): number {
	return Number.NaN
}

export function skyDirection(_theme: Theme, _sky: Sky): Direction {
	return [Number.NaN, Number.NaN, Number.NaN]
}

export function lightDirection(_body: Direction): Direction {
	return [Number.NaN, Number.NaN, Number.NaN]
}

export function turnToStartingView(
	_direction: Direction,
	_startingAngle: number,
): Direction {
	return [Number.NaN, Number.NaN, Number.NaN]
}
