import { REFERENCE_PLACES } from "./reference-places"
import { type CalendarDate, type SunTimes, sunTimes } from "./sun-times"
import type { Theme } from "./theme"

const MS_PER_DAY = 86_400_000

export function localDate(now: Date, timeZone: string): CalendarDate {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone,
		year: "numeric",
		month: "numeric",
		day: "numeric",
	}).formatToParts(now)
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		Number(parts.find((p) => p.type === type)?.value)
	return { year: part("year"), month: part("month"), day: part("day") }
}

function previousDate({ year, month, day }: CalendarDate): CalendarDate {
	const previous = new Date(Date.UTC(year, month - 1, day) - MS_PER_DAY)
	return {
		year: previous.getUTCFullYear(),
		month: previous.getUTCMonth() + 1,
		day: previous.getUTCDate(),
	}
}

// The Theme from a date's sunset onwards, for an instant that may fall on the next date.
function sinceSunset(
	times: Extract<SunTimes, { kind: "sunrise-and-sunset" }>,
	now: Date,
): Theme {
	if (now < times.sunset) {
		return "Day"
	}
	const { endOfDusk } = times
	return endOfDusk.kind === "lasts-until-sunrise" || now < endOfDusk.at
		? "Dusk"
		: "Night"
}

export function resolveTheme(now: Date, timeZone: string | undefined): Theme {
	const place = timeZone === undefined ? undefined : REFERENCE_PLACES[timeZone]
	if (timeZone === undefined || place === undefined) {
		return "Day"
	}
	const date = localDate(now, timeZone)
	const today = sunTimes(date, place.latitude, place.longitude)
	if (today.kind !== "sunrise-and-sunset") {
		return "Day"
	}
	if (now >= today.sunrise) {
		return sinceSunset(today, now)
	}
	// Before today's sunrise, the previous date decides: in summer at high latitudes, its sunset
	// or its dusk can fall after midnight.
	const yesterday = sunTimes(
		previousDate(date),
		place.latitude,
		place.longitude,
	)
	return yesterday.kind === "sunrise-and-sunset"
		? sinceSunset(yesterday, now)
		: "Night"
}
