import type { Theme } from "@/features/theme/theme"
import { WIDE_SCREEN_SETTINGS } from "./quote-settings"

const BEGINNING = "No man"
const END = "is an island"
const AUTHOR = "John Donne"

// For screen readers. Never translated: it is a quotation (spec 005).
export const QUOTE = `${BEGINNING} ${END}`
export const QUOTE_AUTHOR = AUTHOR

export type QuoteLine = {
	text: string
	// The size of its letters, as a share of the width of the Quote.
	size: number
	// Added around its letters, as a share of their size.
	outline: number
	// Layers of blur that make its halo, as shares of the size of its letters. The blur of thin letters
	// is faint: it takes many. Each line has just enough for the contrast of WCAG 2.2 AA: 3 to 1 for the
	// first two lines, which are large, and 4.5 to 1 for the signature (plan 005, D10).
	halo: readonly { blur: number; layers: number }[]
	// How many times taller the line is, upwards from its baseline, at the same width. The height of its
	// capitals and the place of its baseline, from the top of the line, are shares of the size of its letters.
	stretch?: { times: number; ascent: number; baseline: number }
}

export type QuoteLines = {
	first: QuoteLine
	second: QuoteLine
	signature: QuoteLine
}

// Measured once in the typeface of the Quote, since neither ever changes (plan 005, D9). The ink of a
// line is as wide as 1 / size of its letters. The first two lines are as wide as the Quote. The
// letters of the second are smaller, so an outline makes their strokes as thick as those of the first.
const FIRST_LINE: QuoteLine = {
	text: BEGINNING.toUpperCase(),
	size: 0.2597,
	outline: 0,
	halo: [{ blur: 0.25, layers: 6 }],
	// The same on a tall screen.
	stretch: {
		times: WIDE_SCREEN_SETTINGS.stretch / 100,
		ascent: 0.734,
		baseline: 0.888,
	},
}
const SECOND_LINE: QuoteLine = {
	text: END,
	size: 0.2045,
	outline: 0.0076,
	halo: [{ blur: 0.25, layers: 9 }],
}
// On 45 % of the width, like a signature. Its strokes are a little thinner than those of the other
// lines: at this size, the same thickness would look bold.
const SIGNATURE: QuoteLine = {
	text: `— ${AUTHOR}`,
	size: 0.07,
	outline: 0.0344,
	halo: [
		{ blur: 0.12, layers: 6 },
		{ blur: 0.3, layers: 12 },
	],
}

export const QUOTE_LINES: QuoteLines = {
	first: FIRST_LINE,
	second: SECOND_LINE,
	signature: SIGNATURE,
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

// On a wide screen, the words stand in the scene, before the sea.
export const WIDE_SCREEN_COLORS: Readonly<
	Record<Theme, Omit<QuoteColors, "halo"> & { halo?: string }>
> = {
	// Dark enough to need no halo.
	Day: { words: "#17566f", signature: "#0f4358" },
	Dusk: TALL_SCREEN_COLORS.Dusk,
	Night: TALL_SCREEN_COLORS.Night,
}
