import type { Theme } from "../src/features/landing/theme/theme"

export type FallbackCapture = {
	theme: Theme
	timeZone: string
	// The moment the page opens at: its Theme and its sky follow from it (plan 002, D15).
	instant: string
}

export const FALLBACK_CAPTURES: readonly FallbackCapture[] = []
