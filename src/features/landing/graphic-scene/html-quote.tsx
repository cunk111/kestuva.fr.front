import { useMemo } from "react"
import type { Theme } from "../theme/theme"
import { AUTHOR, createContext2D, measureInk, useQuoteFont } from "./quote-font"
import { useQuoteLook } from "./quote-look"
import { setting } from "./quote-setting"

// These words lie over the sea: red by Day, where the sun whitens the water on this side, and pale
// at Dusk and Night.
const COLORS: Readonly<Record<Theme, string>> = {
	// The bright red of the seaplane, chosen by Tom over its dark red.
	Day: "#cf2f27",
	Dusk: "#fff1dc",
	Night: "#eef3ff",
}

// Throwaway trial: the same quote as ordinary HTML text over the scene, about as large as in the
// scene. They stand in the free water to the left of the island, halfway up. A phone has no water
// there, so they stand above the island instead. The place can be tried in the address, in percent:
// /?left=20&top=50
export function HtmlQuote({ theme }: { theme: Theme }) {
	const {
		isHtml,
		isLowerCase,
		size,
		height,
		rise,
		font: fontIndex,
	} = useQuoteLook()
	const font = useQuoteFont(fontIndex)
	const stretch = height / 100
	const lines = useMemo(() => {
		if (font === undefined) {
			return undefined
		}
		const context = createContext2D()
		const measured = [isLowerCase ? "no man" : "NO MAN", "is an island"].map(
			(text) => ({ text, ...measureInk(context, font, text) }),
		)
		// Both lines are as wide as the paragraph's em. The smaller one gets an outline that makes its
		// strokes as thick as those of the larger one.
		const narrowest = Math.min(...measured.map(({ width }) => width))
		const author = measureInk(context, font, AUTHOR.text).width
		return [
			...measured.map(({ text, width, up, baseline }, index) => ({
				text,
				size: 1 / width,
				outline: font.stem * (width / narrowest - 1),
				className: "block leading-none",
				// Upwards from its baseline, with as much room added above.
				style:
					index === 0
						? {
								scale: `1 ${stretch}`,
								transformOrigin: `50% ${baseline}em`,
								marginTop: `${up * (stretch - 1)}em`,
							}
						: undefined,
			})),
			{
				text: AUTHOR.text,
				size: AUTHOR.shareOfWidth / author,
				outline: Math.max(
					0,
					font.stem *
						((AUTHOR.shareOfStem * author) / (AUTHOR.shareOfWidth * narrowest) -
							1),
				),
				className: "mt-[0.4em] block text-right leading-none",
				style: undefined,
			},
		]
	}, [font, isLowerCase, stretch])
	if (!isHtml || font === undefined || lines === undefined) {
		return null
	}

	const isPortrait = window.innerWidth < window.innerHeight
	const width = ((isPortrait ? 22 : 27) * size) / 100
	const top = setting("top", isPortrait ? 38.2 : 50)
	const up = rise / 100
	// On a phone, just below the Theme toggle, which takes nearly the whole width.
	const highest = isPortrait ? 4 : 1
	const left = setting("left", isPortrait ? 38.2 : 15)
	return (
		<p
			// Dragging the scene also works on the words.
			className="pointer-events-none absolute z-10 whitespace-nowrap text-center"
			style={{
				// Large words move to the right rather than out of the screen.
				left: `max(${left}%, ${width / 2}vh + 1rem)`,
				// From its middle at the starting place to its top edge near the top of the screen.
				top: `calc(${top * (1 - up)}% + ${highest * up}rem)`,
				translate: `-50% ${-50 * (1 - up)}%`,
				color: COLORS[theme],
				fontFamily: `"${font.family}"`,
				fontSize: `${width}vh`,
			}}
		>
			{lines.map((line) => (
				<span
					key={line.text}
					className={line.className}
					style={{
						...line.style,
						fontSize: `${line.size}em`,
						WebkitTextStroke: `${line.outline}em`,
					}}
				>
					{line.text}
				</span>
			))}
		</p>
	)
}
