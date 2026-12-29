import localFont from "next/font/local"
import { QUOTE_LINES, type QuoteLines } from "./quote-words"

// Noto Serif Display Thin, reduced to the letters of the Quote (2 kB instead of 15).
const quoteFont = localFont({
	src: "../../../../public/fonts/quote-thin.woff2",
	// The proportions of the lines fit this typeface only: another one, even for a moment, would show
	// two lines of different widths.
	display: "block",
	adjustFontFallback: false,
})

// Lines go with the typeface they were measured in.
export type QuoteWriting = { fontFamily: string; lines: QuoteLines }

export const QUOTE_WRITING: QuoteWriting = {
	fontFamily: quoteFont.style.fontFamily,
	lines: QUOTE_LINES,
}
