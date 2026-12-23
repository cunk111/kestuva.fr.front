// Where the sun stands on the celestial sphere, after the NOAA solar calculator's equations (the
// "General Solar Position" spreadsheet of NOAA's Global Monitoring Laboratory). Shared by the times
// of sunrise and sunset and by the position of the sun in the sky (D5).

export const JULIAN_DAY_OF_UNIX_EPOCH = 2_440_587.5
export const MS_PER_DAY = 86_400_000
export const MINUTES_PER_DAY = 1440
export const MINUTES_PER_DEGREE_OF_HOUR_ANGLE = 4

const JULIAN_DAY_OF_J2000 = 2_451_545
const DAYS_PER_JULIAN_CENTURY = 36_525

export const toRadians = (degrees: number) => (degrees * Math.PI) / 180
export const toDegrees = (radians: number) => (radians * 180) / Math.PI

// The declination is in radians. The equation of time is how far the sun runs ahead of mean solar
// time, in minutes.
export type SolarPosition = {
	declination: number
	equationOfTimeMinutes: number
}

export function solarPosition(julianDay: number): SolarPosition {
	const t = (julianDay - JULIAN_DAY_OF_J2000) / DAYS_PER_JULIAN_CENTURY

	const meanLongitude = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360
	const meanAnomaly = 357.52911 + t * (35999.05029 - 0.0001537 * t)
	const eccentricity = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
	const m = toRadians(meanAnomaly)
	const equationOfCentre =
		Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
		Math.sin(2 * m) * (0.019993 - 0.000101 * t) +
		Math.sin(3 * m) * 0.000289
	const omega = toRadians(125.04 - 1934.136 * t)
	const apparentLongitude =
		meanLongitude + equationOfCentre - 0.00569 - 0.00478 * Math.sin(omega)
	const meanObliquity =
		23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60
	const obliquity = toRadians(meanObliquity + 0.00256 * Math.cos(omega))

	const declination = Math.asin(
		Math.sin(obliquity) * Math.sin(toRadians(apparentLongitude)),
	)
	const y = Math.tan(obliquity / 2) ** 2
	const l0 = toRadians(meanLongitude)
	const equationOfTimeMinutes =
		MINUTES_PER_DEGREE_OF_HOUR_ANGLE *
		toDegrees(
			y * Math.sin(2 * l0) -
				2 * eccentricity * Math.sin(m) +
				4 * eccentricity * y * Math.sin(m) * Math.cos(2 * l0) -
				0.5 * y * y * Math.sin(4 * l0) -
				1.25 * eccentricity * eccentricity * Math.sin(2 * m),
		)
	return { declination, equationOfTimeMinutes }
}
