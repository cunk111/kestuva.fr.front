import type { Theme } from "../theme/theme"

export type QuoteLine = {
	text: string
	// The size of its letters, as a share of the width of the Quote.
	size: number
	// Added around its letters, as a share of their size.
	outline: number
}

// Measured once in the typeface of the Quote, since neither ever changes (plan 005, D9). The ink of a
// line is as wide as 1 / size of its letters. The first two lines are as wide as the Quote. The
// letters of the second are smaller, so an outline makes their strokes as thick as those of the first.
export const FIRST_LINE: QuoteLine = {
	text: "NO MAN",
	size: 0.2438,
	outline: 0,
}
export const SECOND_LINE: QuoteLine = {
	text: "is an island",
	size: 0.1897,
	outline: 0.0086,
}
// On 45 % of the width, like a signature. Its strokes are a little thinner than those of the other
// lines: at this size, the same thickness would look bold.
export const SIGNATURE: QuoteLine = {
	text: "— John Donne",
	size: 0.069,
	outline: 0.0337,
}

export type QuoteColors = {
	words: string
	signature: string
	// That of the scene behind the words, lighter by Day and darker at Dusk and Night.
	halo: string
}

// On a tall screen, the words lie over the sky and the sea.
export const TALL_SCREEN_COLORS: Readonly<Record<Theme, QuoteColors>> = {
	// The bright red of the seaplane. The signature is small, and small text needs more contrast: it takes
	// the dark red of the same seaplane (plan 005, D10).
	Day: { words: "#cf2f27", signature: "#8a2026", halo: "#e4f7f2" },
	Dusk: { words: "#fff1dc", signature: "#fff1dc", halo: "#4a1430" },
	Night: { words: "#eef3ff", signature: "#eef3ff", halo: "#0b1a3a" },
}

export const WIDE_SCREEN_COLORS = TALL_SCREEN_COLORS
