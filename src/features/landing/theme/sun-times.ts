// Sunrise and sunset after the NOAA solar calculator's equations (the "General Solar Position"
// spreadsheet of NOAA's Global Monitoring Laboratory), accurate to about a minute away from the poles.

export type CalendarDate = { year: number; month: number; day: number }

// Dusk ends when the sun is 6° below the horizon (civil twilight, D11). In summer at high latitudes
// it never goes that low, and dusk lasts until the next sunrise (AC2.10).
export type EndOfDusk =
	{ kind: "ends"; at: Date } | { kind: "lasts-until-sunrise" }

export type SunTimes =
	| {
			kind: "sunrise-and-sunset"
			sunrise: Date
			sunset: Date
			endOfDusk: EndOfDusk
	  }
	| { kind: "polar-day" }
	| { kind: "polar-night" }

// The sun's centre is 0.833° below the horizon at sunrise and sunset: refraction plus its radius.
const SUNRISE_ZENITH_DEGREES = 90.833
// Civil twilight ends with the sun's centre 6° below the horizon (D11).
const END_OF_DUSK_ZENITH_DEGREES = 96
const MINUTES_PER_DAY = 1440
const MINUTES_PER_DEGREE_OF_HOUR_ANGLE = 4
const JULIAN_DAY_OF_UNIX_EPOCH = 2_440_587.5
const JULIAN_DAY_OF_J2000 = 2_451_545
const DAYS_PER_JULIAN_CENTURY = 36_525
const MS_PER_DAY = 86_400_000

const toRadians = (degrees: number) => (degrees * Math.PI) / 180
const toDegrees = (radians: number) => (radians * 180) / Math.PI

type SolarPosition = { declination: number; equationOfTimeMinutes: number }

function solarPosition(julianDay: number): SolarPosition {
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

export function sunTimes(
	date: CalendarDate,
	latitude: number,
	longitude: number,
): SunTimes {
	const midnightUtc = Date.UTC(date.year, date.month - 1, date.day)
	// Local solar noon of that calendar date, in minutes after its UTC midnight. Evaluating the
	// sun's position at that instant, rather than at UTC midnight, keeps far longitudes accurate.
	const approximateNoonMinutes =
		720 - MINUTES_PER_DEGREE_OF_HOUR_ANGLE * longitude
	const julianDay =
		midnightUtc / MS_PER_DAY +
		JULIAN_DAY_OF_UNIX_EPOCH +
		approximateNoonMinutes / MINUTES_PER_DAY
	const { declination, equationOfTimeMinutes } = solarPosition(julianDay)

	const phi = toRadians(latitude)
	// The cosine of the hour angle at which the sun's centre reaches a zenith angle. Above 1, the
	// sun stays lower all day; below -1, it stays higher all day.
	const cosHourAngle = (zenithDegrees: number) =>
		Math.cos(toRadians(zenithDegrees)) /
			(Math.cos(phi) * Math.cos(declination)) -
		Math.tan(phi) * Math.tan(declination)
	const minutesFromNoon = (cosine: number) =>
		MINUTES_PER_DEGREE_OF_HOUR_ANGLE * toDegrees(Math.acos(cosine))

	const sunriseCosine = cosHourAngle(SUNRISE_ZENITH_DEGREES)
	if (sunriseCosine > 1) {
		return { kind: "polar-night" }
	}
	if (sunriseCosine < -1) {
		return { kind: "polar-day" }
	}

	const halfDayMinutes = minutesFromNoon(sunriseCosine)
	const duskCosine = cosHourAngle(END_OF_DUSK_ZENITH_DEGREES)
	const solarNoonMinutes = approximateNoonMinutes - equationOfTimeMinutes
	const atMinutes = (minutes: number) =>
		new Date(midnightUtc + minutes * 60_000)

	return {
		kind: "sunrise-and-sunset",
		sunrise: atMinutes(solarNoonMinutes - halfDayMinutes),
		sunset: atMinutes(solarNoonMinutes + halfDayMinutes),
		endOfDusk:
			// Below -1, the sun stays higher than 6° below the horizon all night.
			duskCosine < -1
				? { kind: "lasts-until-sunrise" }
				: {
						kind: "ends",
						at: atMinutes(solarNoonMinutes + minutesFromNoon(duskCosine)),
					},
	}
}
