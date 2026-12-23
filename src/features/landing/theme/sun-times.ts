import {
	JULIAN_DAY_OF_UNIX_EPOCH,
	MINUTES_PER_DAY,
	MINUTES_PER_DEGREE_OF_HOUR_ANGLE,
	MS_PER_DAY,
	solarPosition,
	toDegrees,
	toRadians,
} from "./solar-position"

// Sunrise and sunset after the NOAA solar calculator's equations (solar-position.ts), accurate to
// about a minute away from the poles.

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

// The sun's declination and the solar noon of a calendar date, in minutes after its UTC midnight.
function noonOf(date: CalendarDate, longitude: number) {
	const midnightUtc = Date.UTC(date.year, date.month - 1, date.day)
	// Evaluating the sun's position at the approximate local noon, rather than at UTC midnight,
	// keeps far longitudes accurate.
	const approximateNoonMinutes =
		720 - MINUTES_PER_DEGREE_OF_HOUR_ANGLE * longitude
	const julianDay =
		midnightUtc / MS_PER_DAY +
		JULIAN_DAY_OF_UNIX_EPOCH +
		approximateNoonMinutes / MINUTES_PER_DAY
	const { declination, equationOfTimeMinutes } = solarPosition(julianDay)
	return {
		midnightUtc,
		declination,
		solarNoonMinutes: approximateNoonMinutes - equationOfTimeMinutes,
	}
}

// When the sun is highest on that calendar date, even on a polar day or a polar night, when there
// is no sunrise or sunset to frame it.
export function solarNoon(date: CalendarDate, longitude: number): Date {
	const { midnightUtc, solarNoonMinutes } = noonOf(date, longitude)
	return new Date(midnightUtc + solarNoonMinutes * 60_000)
}

export function sunTimes(
	date: CalendarDate,
	latitude: number,
	longitude: number,
): SunTimes {
	const { midnightUtc, declination, solarNoonMinutes } = noonOf(date, longitude)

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
