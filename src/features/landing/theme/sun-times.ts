export type CalendarDate = { year: number; month: number; day: number }

export type SunTimes =
	| { kind: "sunrise-and-sunset"; sunrise: Date; sunset: Date }
	| { kind: "polar-day" }
	| { kind: "polar-night" }

export function sunTimes(
	_date: CalendarDate,
	_latitude: number,
	_longitude: number,
): SunTimes {
	return { kind: "polar-night" }
}
