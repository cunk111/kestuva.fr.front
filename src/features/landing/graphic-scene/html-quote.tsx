import type { Theme } from "../theme/theme"
import { QUOTE_FONT, QUOTE_STEM, useQuoteFont } from "./quote-font"
import { setting } from "./quote-setting"

// How wide each line is, measured from its ink, as a multiple of its font size.
const WIDTHS = { "NO MAN": 3.886, "no man": 3.378, "is an island": 4.961 }

// These words lie over the sea: dark by Day, where the sun whitens the water on this side, and pale
// at Dusk and Night.
const COLORS: Readonly<Record<Theme, string>> = {
	Day: "#0b3a4d",
	Dusk: "#fff1dc",
	Night: "#eef3ff",
}

// Throwaway trial: the same quote as ordinary HTML text over the scene, about as large as in the
// scene. They stand in the free water to the left of the island, halfway up. A phone has no water
// there, so they stand above the island instead. The place can be tried in the address, in percent:
// /?left=20&top=50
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
	const isPortrait = window.innerWidth < window.innerHeight
	const first = isLowerCase ? "no man" : "NO MAN"
	const thickest = QUOTE_STEM / WIDTHS[first]
	return (
		<p
			// Dragging the scene also works on the words.
			className="pointer-events-none absolute z-10 -translate-1/2 whitespace-nowrap text-center text-[27vh] portrait:text-[22vh]"
			style={{
				left: `${setting("left", isPortrait ? 38.2 : 15)}%`,
				top: `${setting("top", isPortrait ? 38.2 : 50)}%`,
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
