// Where the sun stands in the sky, seen from a place on Earth: its azimuth, in degrees from north
// towards east, and the height of its centre above the horizon, in degrees, without refraction.
export type SunPosition = { azimuth: number; height: number }

export function sunPosition(
	_instant: Date,
	_latitude: number,
	_longitude: number,
): SunPosition {
	return { azimuth: Number.NaN, height: Number.NaN }
}
