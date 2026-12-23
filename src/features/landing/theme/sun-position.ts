import {
	JULIAN_DAY_OF_UNIX_EPOCH,
	MINUTES_PER_DEGREE_OF_HOUR_ANGLE,
	MS_PER_DAY,
	solarPosition,
	toDegrees,
	toRadians,
} from "./solar-position"

// Where the sun stands in the sky, seen from a place on Earth: its azimuth, in degrees from north
// towards east, and the height of its centre above the horizon, in degrees, without refraction.
export type SunPosition = { azimuth: number; height: number }

const MS_PER_MINUTE = 60_000

export function sunPosition(
	instant: Date,
	latitude: number,
	longitude: number,
): SunPosition {
	const ms = instant.getTime()
	const { declination, equationOfTimeMinutes } = solarPosition(
		ms / MS_PER_DAY + JULIAN_DAY_OF_UNIX_EPOCH,
	)

	const minutesAfterUtcMidnight =
		(((ms % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY) / MS_PER_MINUTE
	const trueSolarMinutes =
		minutesAfterUtcMidnight +
		equationOfTimeMinutes +
		MINUTES_PER_DEGREE_OF_HOUR_ANGLE * longitude
	// How far the sun has gone past the local meridian: negative in the morning, positive after noon.
	const hourAngle = toRadians(
		trueSolarMinutes / MINUTES_PER_DEGREE_OF_HOUR_ANGLE - 180,
	)

	const phi = toRadians(latitude)
	const sinHeight =
		Math.sin(phi) * Math.sin(declination) +
		Math.cos(phi) * Math.cos(declination) * Math.cos(hourAngle)
	// Measured from south towards west. atan2 stays defined at the poles and with the sun overhead,
	// where the usual formula divides by zero.
	const azimuthFromSouth = Math.atan2(
		Math.sin(hourAngle) * Math.cos(declination),
		Math.cos(hourAngle) * Math.cos(declination) * Math.sin(phi) -
			Math.sin(declination) * Math.cos(phi),
	)

	return {
		azimuth: (((toDegrees(azimuthFromSouth) + 180) % 360) + 360) % 360,
		height: toDegrees(Math.asin(Math.min(1, Math.max(-1, sinHeight)))),
	}
}
