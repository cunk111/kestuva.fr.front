import { moonPhase } from "./moon-phase"
import { REFERENCE_PLACES, type ReferencePlace } from "./reference-places"
import { localDate } from "./resolve-theme"
import { type SunPosition, sunPosition } from "./sun-position"
import { type CalendarDate, solarNoon, sunTimes } from "./sun-times"
import type { Theme } from "./theme"

// What the sky of the Graphic Scene holds: the sun, with its azimuth (degrees from north towards
// east) and the height of its centre (degrees above the horizon), or the moon, with its phase and
// the side its light comes from, as seen by someone facing it (D6).
export type Sky =
	| { kind: "sun"; azimuth: number; height: number; isLow: boolean }
	| { kind: "moon"; phase: number; litSide: "left" | "right" }

// At Dusk, the centre of the sun sits this far below the horizon, so that only a sliver of the
// disc shows above the sea (AC1.3). T5 draws a disc wide enough for that.
export const DUSK_SUN_HEIGHT = -1.5

// Below this height, the sun of Day is low, and the sky and the sea turn pinkish (AC1.1).
export const LOW_SUN_HEIGHT = 1
// The Theme counts the sun as risen when its centre is 0.833° below the horizon, refraction
// included, and sunTimes is a minute or so off: lower than this, as in a polar night, it is not.
const LOWEST_RISEN_SUN_HEIGHT = -1

// The calibration of D2, which is also the default position of D7.
export const CALIBRATION_TIME_ZONE = "Europe/Paris"
export const CALIBRATION_INSTANT = new Date("2027-03-20T13:00:00Z")

// The thinnest crescent the moon ever shows, as the lit share of its disc (AC2.3, D10).
export const THINNEST_CRESCENT = 0.04
// The phase at which a waxing moon shows that crescent: the lit share is (1 - cos 2πφ) / 2.
const THINNEST_CRESCENT_PHASE =
	Math.acos(1 - 2 * THINNEST_CRESCENT) / (2 * Math.PI)

const MS_PER_MINUTE = 60_000

function sunsetAzimuth(date: CalendarDate, place: ReferencePlace) {
	const times = sunTimes(date, place.latitude, place.longitude)
	return times.kind === "sunrise-and-sunset"
		? sunPosition(times.sunset, place.latitude, place.longitude).azimuth
		: undefined
}

// Computed once from the calibration moment. Paris is in the reference places and has a sunset
// every day of March: if either fails, the table of reference places is broken.
const DEFAULT_SUN: Readonly<Record<"Day" | "Dusk", SunPosition>> = (() => {
	const place = REFERENCE_PLACES[CALIBRATION_TIME_ZONE]
	const date = localDate(CALIBRATION_INSTANT, CALIBRATION_TIME_ZONE)
	const duskAzimuth = place && sunsetAzimuth(date, place)
	if (place === undefined || duskAzimuth === undefined) {
		throw new Error(`No calibration sun in ${CALIBRATION_TIME_ZONE}`)
	}
	return {
		Day: sunPosition(CALIBRATION_INSTANT, place.latitude, place.longitude),
		Dusk: { azimuth: duskAzimuth, height: DUSK_SUN_HEIGHT },
	}
})()

function sun({ azimuth, height }: SunPosition): Sky {
	return { kind: "sun", azimuth, height, isLow: false }
}

function daySun(
	now: Date,
	date: CalendarDate,
	place: ReferencePlace,
	isChosenByHand: boolean,
): Sky {
	if (isChosenByHand) {
		const noon = sunPosition(
			solarNoon(date, place.longitude),
			place.latitude,
			place.longitude,
		)
		return noon.height < 0 ? sun(DEFAULT_SUN.Day) : sun(noon)
	}
	const { azimuth, height } = sunPosition(now, place.latitude, place.longitude)
	if (height < LOWEST_RISEN_SUN_HEIGHT) {
		return sun(DEFAULT_SUN.Day)
	}
	// Just below the horizon, the sun stays on it, in its real direction (AC1.1).
	return {
		kind: "sun",
		azimuth,
		height: Math.max(height, 0),
		isLow: height < LOW_SUN_HEIGHT,
	}
}

// Without a sunset that day, on a polar day or a polar night, the default direction stands in.
function duskSun(date: CalendarDate, place: ReferencePlace): Sky {
	const azimuth = sunsetAzimuth(date, place)
	return azimuth === undefined
		? sun(DEFAULT_SUN.Dusk)
		: sun({ azimuth, height: DUSK_SUN_HEIGHT })
}

// Noon on a calendar date in a time zone, as an instant: the phase "of that day" (AC2.3).
function localNoon({ year, month, day }: CalendarDate, timeZone: string) {
	const noonInUtc = Date.UTC(year, month - 1, day, 12)
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone,
		hourCycle: "h23",
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
	}).formatToParts(noonInUtc)
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		Number(parts.find((p) => p.type === type)?.value)
	const wallClock = Date.UTC(
		part("year"),
		part("month") - 1,
		part("day"),
		part("hour"),
		part("minute"),
	)
	const offset = wallClock - noonInUtc
	return new Date(
		noonInUtc - Math.round(offset / MS_PER_MINUTE) * MS_PER_MINUTE,
	)
}

function moon(
	now: Date,
	timeZone: string,
	place: ReferencePlace | undefined,
): Sky {
	const { phase, isWaxing } = moonPhase(
		localNoon(localDate(now, timeZone), timeZone),
	)
	const litShare = (1 - Math.cos(2 * Math.PI * phase)) / 2
	const shownPhase =
		litShare >= THINNEST_CRESCENT
			? phase
			: isWaxing
				? THINNEST_CRESCENT_PHASE
				: 1 - THINNEST_CRESCENT_PHASE
	// A waxing moon is lit from the west: on the right when facing it from the northern hemisphere,
	// on the left from the southern one. Without a reference place, the north is assumed.
	const isSouthern = place !== undefined && place.latitude < 0
	return {
		kind: "moon",
		phase: shownPhase,
		litSide: isWaxing !== isSouthern ? "right" : "left",
	}
}

export function resolveSky(
	now: Date,
	timeZone: string | undefined,
	theme: Theme,
	isChosenByHand: boolean,
): Sky {
	const place = timeZone === undefined ? undefined : REFERENCE_PLACES[timeZone]
	if (timeZone === undefined || place === undefined) {
		// Without a reference place, the moon's date is taken in UTC: Intl may not know the time zone.
		return theme === "Night"
			? moon(now, "UTC", undefined)
			: sun(DEFAULT_SUN[theme])
	}
	if (theme === "Night") {
		return moon(now, timeZone, place)
	}
	const date = localDate(now, timeZone)
	return theme === "Day"
		? daySun(now, date, place, isChosenByHand)
		: duskSun(date, place)
}
