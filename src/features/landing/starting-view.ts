import {
	CALIBRATION_INSTANT,
	CALIBRATION_TIME_ZONE,
	resolveSky,
	type Sky,
} from "@/features/theme/resolve-sky"
import type { Theme } from "@/features/theme/theme"

// A direction in the Graphic Scene: x to the right of the starting view of spec 001, y up, z
// towards the viewer.
export type Direction = readonly [x: number, y: number, z: number]

const DEGREE = Math.PI / 180
const FULL_TURN = 2 * Math.PI

// Where the body of each Theme (the sun, or the moon at Night) sits as seen from the starting view,
// in degrees: 0 straight ahead, growing to the right (D1).
export const BODY_IN_VIEW: Readonly<Record<Theme, number>> = {
	// The light of spec 001 came from [-0.68, 0.8, 0.3]: behind the viewer's left shoulder, which
	// lights the front of the hut.
	Day: Math.atan2(-0.68, -0.3) / DEGREE,
	// A portrait phone shows about 8° on each side of the centre: slightly left, but on screen.
	Dusk: -6,
	Night: -6,
}

// How high the moon stands, in degrees. The starting view shows only the lowest 4° of the sky, so
// the moon rises just above the sea.
export const MOON_HEIGHT = 1.5

// The light that casts shadows never comes from lower than this, in degrees (D3).
export const LOWEST_LIGHT_HEIGHT = 15

// A direction from its angle as seen from the starting view of 001 and its height, in degrees.
export function directionAt(angle: number, height: number): Direction {
	const across = Math.cos(height * DEGREE)
	return [
		across * Math.sin(angle * DEGREE),
		Math.sin(height * DEGREE),
		-across * Math.cos(angle * DEGREE),
	]
}

function sunOf(sky: Sky) {
	if (sky.kind !== "sun") {
		throw new Error("The calibration of the island's north needs a sun")
	}
	return sky
}

// The island's north (D2): a compass azimuth lies at this azimuth plus NORTH, as seen from the
// starting view of 001. It is chosen so that the sun of the calibration lands where the Day sun is
// designed to be, and so the calibration opens on the starting view of 001.
const NORTH =
	BODY_IN_VIEW.Day -
	sunOf(resolveSky(CALIBRATION_INSTANT, CALIBRATION_TIME_ZONE, "Day", false))
		.azimuth

// Where the body of the sky is in the scene. The moon has a fixed spot on the island (D10).
export function skyDirection(theme: Theme, sky: Sky): Direction {
	return sky.kind === "moon"
		? directionAt(BODY_IN_VIEW[theme], MOON_HEIGHT)
		: directionAt(sky.azimuth + NORTH, sky.height)
}

// The angle the view opens at, in radians, as the View of view-angle.ts counts it: the one that
// puts the body of the Theme where it is designed to be (D1). The moon's spot is chosen for the
// starting view of 001, so the Night opens there.
export function startingAngle(theme: Theme, sky: Sky): number {
	if (sky.kind === "moon") {
		return 0
	}
	const angle = (BODY_IN_VIEW[theme] - (sky.azimuth + NORTH)) * DEGREE
	return ((angle % FULL_TURN) + FULL_TURN) % FULL_TURN
}

export function lightDirection(body: Direction): Direction {
	const [x, y, z] = body
	const height = Math.atan2(y, Math.hypot(x, z)) / DEGREE
	return height >= LOWEST_LIGHT_HEIGHT
		? body
		: directionAt(Math.atan2(x, -z) / DEGREE, LOWEST_LIGHT_HEIGHT)
}

// A direction designed for the starting view of 001, for a view that starts turned by an angle
// (D9): the same turn as the camera's around the island.
export function turnToStartingView(
	[x, y, z]: Direction,
	startingAngle: number,
): Direction {
	const cos = Math.cos(startingAngle)
	const sin = Math.sin(startingAngle)
	return [cos * x + sin * z, y, -sin * x + cos * z]
}
