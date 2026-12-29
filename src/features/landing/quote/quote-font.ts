import localFont from "next/font/local"

// Source Serif 4 ExtraLight, reduced to the letters of the Quote (2 kB instead of 20). Its licence
// keeps the name "Source" for the original, so the reduced file has another one.
export const quoteFont = localFont({
	src: "../../../../public/fonts/quote-extralight.woff2",
	// The proportions of the lines fit this typeface only: another one, even for a moment, would show
	// two lines of different widths.
	display: "block",
	adjustFontFallback: false,
})
