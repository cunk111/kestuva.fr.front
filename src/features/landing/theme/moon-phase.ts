// How far the moon is through its cycle: 0 at the new moon, 0.5 at the full moon, back to 1. It is
// waxing during the first half and waning during the second (D4).
export type MoonPhase = { phase: number; isWaxing: boolean }

// Times of the new and full moons after Meeus, Astronomical Algorithms, 2nd edition, chapter 49:
// the mean phase, then its main periodic corrections. The planetary corrections and the smallest
// terms, each under a minute, are left out. Meeus counts in dynamical time, about a minute ahead of
// UTC today; the difference is far below what the picture of the moon can show.

const JULIAN_DAY_OF_UNIX_EPOCH = 2_440_587.5
const MS_PER_DAY = 86_400_000
const SYNODIC_MONTH_IN_DAYS = 29.530588861
// The mean new moon of 2000-01-06, from which Meeus counts lunations.
const FIRST_MEAN_NEW_MOON = 2_451_550.09766
const LUNATIONS_PER_CENTURY = 1236.85

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

// [coefficient at a new moon, at a full moon, power of E, multiples of M, M′ and F]
type Term = readonly [
	newMoon: number,
	fullMoon: number,
	eccentricityPower: number,
	sun: number,
	moon: number,
	latitude: number,
]

// Meeus, table of corrections for the new and full moons, from the largest down to 0.0002 days.
const TERMS: readonly Term[] = [
	[-0.4072, -0.40614, 0, 0, 1, 0],
	[0.17241, 0.17302, 1, 1, 0, 0],
	[0.01608, 0.01614, 0, 0, 2, 0],
	[0.01039, 0.01043, 0, 0, 0, 2],
	[0.00739, 0.00734, 1, -1, 1, 0],
	[-0.00514, -0.00515, 1, 1, 1, 0],
	[0.00208, 0.00209, 2, 2, 0, 0],
	[-0.00111, -0.00111, 0, 0, 1, -2],
	[-0.00057, -0.00057, 0, 0, 1, 2],
	[0.00056, 0.00056, 1, 1, 2, 0],
	[-0.00042, -0.00042, 0, 0, 3, 0],
	[0.00042, 0.00042, 1, 1, 0, 2],
	[0.00038, 0.00038, 1, 1, 0, -2],
	[-0.00024, -0.00024, 1, -1, 2, 0],
]
// The term in the longitude of the moon's ascending node, Ω, the same at both phases.
const NODE_TERM = -0.00017

// The Julian day of the new moon (k a whole number) or the full moon (k + 0.5) of lunation k.
function trueMoonPhase(k: number): number {
	const t = k / LUNATIONS_PER_CENTURY
	const meanPhase =
		FIRST_MEAN_NEW_MOON +
		SYNODIC_MONTH_IN_DAYS * k +
		t * t * (0.00015437 + t * (-0.00000015 + t * 0.00000000073))
	const eccentricity = 1 - t * (0.002516 + t * 0.0000074)
	const sun = toRadians(
		2.5534 + 29.1053567 * k - t * t * (0.0000014 + t * 0.00000011),
	)
	const moon = toRadians(
		201.5643 +
			385.81693528 * k +
			t * t * (0.0107582 + t * (0.00001238 - t * 0.000000058)),
	)
	const latitude = toRadians(
		160.7108 +
			390.67050284 * k -
			t * t * (0.0016118 + t * (0.00000227 - t * 0.000000011)),
	)
	const node = toRadians(
		124.7746 - 1.56375588 * k + t * t * (0.0020672 + t * 0.00000215),
	)
	const isFullMoon = k - Math.floor(k) !== 0

	let correction = NODE_TERM * Math.sin(node)
	for (const [
		newMoon,
		fullMoon,
		eccentricityPower,
		sunMultiple,
		moonMultiple,
		latitudeMultiple,
	] of TERMS) {
		correction +=
			(isFullMoon ? fullMoon : newMoon) *
			eccentricity ** eccentricityPower *
			Math.sin(
				sunMultiple * sun + moonMultiple * moon + latitudeMultiple * latitude,
			)
	}
	return meanPhase + correction
}

export function moonPhase(instant: Date): MoonPhase {
	const julianDay = instant.getTime() / MS_PER_DAY + JULIAN_DAY_OF_UNIX_EPOCH

	// The mean lunation is a good first guess; the true new moon can be about 14 hours from it.
	let k = Math.floor((julianDay - FIRST_MEAN_NEW_MOON) / SYNODIC_MONTH_IN_DAYS)
	if (trueMoonPhase(k) > julianDay) {
		k -= 1
	} else if (trueMoonPhase(k + 1) <= julianDay) {
		k += 1
	}
	const newMoon = trueMoonPhase(k)
	const fullMoon = trueMoonPhase(k + 0.5)
	const nextNewMoon = trueMoonPhase(k + 1)

	// Each half of the cycle runs at its own pace: from new to full moon can take between 13.9 and
	// 15.6 days, so the full moon only lands on 0.5 if the two halves are measured apart.
	const phase =
		julianDay < fullMoon
			? (0.5 * (julianDay - newMoon)) / (fullMoon - newMoon)
			: 0.5 + (0.5 * (julianDay - fullMoon)) / (nextNewMoon - fullMoon)
	return { phase, isWaxing: phase < 0.5 }
}
