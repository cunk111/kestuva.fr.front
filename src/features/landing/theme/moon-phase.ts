// How far the moon is through its cycle: 0 at the new moon, 0.5 at the full moon, back to 1. It is
// waxing during the first half and waning during the second (D4).
export type MoonPhase = { phase: number; isWaxing: boolean }

export function moonPhase(_instant: Date): MoonPhase {
	return { phase: Number.NaN, isWaxing: false }
}
