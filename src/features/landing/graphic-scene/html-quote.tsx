import type { Theme } from "../theme/theme"
import { QUOTE_FONT, QUOTE_STEM, useQuoteFont } from "./quote-font"
import { setting } from "./quote-setting"

// How wide each line is, measured from its ink, as a multiple of its font size.
const WIDTHS = { "NO MAN": 3.886, "no man": 3.378, "is an island": 4.961 }

// Pale in every Theme: these words lie over the sea and the island, where the dark colours of the
// words in the sky cannot be read.
const COLORS: Readonly<Record<Theme, string>> = {
	Day: "#ffffff",
	Dusk: "#fff1dc",
	Night: "#eef3ff",
}

// Throwaway trial: the same quote as ordinary HTML text over the scene, about as large as in the
// scene, and centred on the golden ratio from the top left corner: 1 - 1 / 1.618 = 38.2 %. The place can
// be tried in the address, in percent: /?left=38.2&top=23.6
export function HtmlQuote({
	theme,
	isLowerCase,
}: {
	theme: Theme
	isLowerCase: boolean
}) {
	const isFontReady = useQuoteFont()
	if (!isFontReady) {
		return null
	}
	const first = isLowerCase ? "no man" : "NO MAN"
	const thickest = QUOTE_STEM / WIDTHS[first]
	return (
		<p
			// Dragging the scene also works on the words.
			className="pointer-events-none absolute z-10 -translate-1/2 whitespace-nowrap text-center text-[27vh] portrait:text-[22vh]"
			style={{
				left: `${setting("left", 38.2)}%`,
				top: `${setting("top", 38.2)}%`,
				color: COLORS[theme],
				fontFamily: QUOTE_FONT,
				fontWeight: 100,
			}}
		>
			{([first, "is an island"] as const).map((line) => (
				<span
					key={line}
					className="block leading-none"
					style={{
						fontSize: `${1 / WIDTHS[line]}em`,
						// The second line is smaller: an outline gives it the same strokes as the first.
						WebkitTextStroke: `${thickest * WIDTHS[line] - QUOTE_STEM}em`,
					}}
				>
					{line}
				</span>
			))}
		</p>
	)
}
