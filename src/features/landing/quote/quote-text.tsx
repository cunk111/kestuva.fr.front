import type { Theme } from "@/features/theme/theme"
import { QUOTE_WRITING, type QuoteWriting } from "./quote-font"
import { type QuoteSettings, TALL_SCREEN_SETTINGS } from "./quote-settings"
import { type QuoteLine, TALL_SCREEN_COLORS } from "./quote-words"

function Line({
	line: { text, size, outline, halo, stretch },
	color,
	haloColor,
	moreHalo,
	className = "",
}: {
	line: QuoteLine
	color: string
	haloColor: string
	moreHalo: number
	className?: string
}) {
	return (
		<span
			className={`block leading-none ${className}`}
			style={{
				fontSize: `${size}em`,
				WebkitTextStroke: `${outline}em`,
				color,
				textShadow: halo
					.flatMap(({ blur, layers }) =>
						Array.from(
							{ length: layers + moreHalo },
							() => `0 0 ${blur}em ${haloColor}`,
						),
					)
					.join(", "),
				...(stretch && {
					scale: `1 ${stretch.times}`,
					transformOrigin: `50% ${stretch.baseline}em`,
					marginTop: `${stretch.ascent * (stretch.times - 1)}em`,
				}),
			}}
		>
			{text}
		</span>
	)
}

// Where the text starts from, in percent of the screen, and its width at 100 %, in percent of the
// height of the screen, which the island follows too. A wide screen has free water to the left of the
// island, and a tall one has none, so the text is above the island there. "highest" is in rem.
const TALL_PLACE = { left: 38.2, top: 38.2, width: 22, highest: 4 }
const WIDE_PLACE = { left: 15, top: 50, width: 27, highest: 1 }

function placeOfText({ size, rise }: QuoteSettings, isTallScreen: boolean) {
	const place = isTallScreen ? TALL_PLACE : WIDE_PLACE
	// The size of its letters is the width of the Quote, never more than that of the screen.
	const width = `min(${(place.width * size) / 100}dvh, 100vw - 2rem)`
	const up = rise / 100
	return {
		fontSize: width,
		// Large words move to the right rather than out of the screen.
		left: `max(${place.left}%, ${width} / 2 + 1rem)`,
		// From its middle at the starting place to its top edge near the top of the screen.
		top: `calc(${place.top * (1 - up)}% + ${place.highest * up}rem)`,
		translate: `-50% ${-50 * (1 - up)}%`,
	}
}

// The Quote as text of the page, above the island of a tall screen. It stays at its place when the
// view turns.
export function QuoteText({
	theme,
	isTallScreen = true,
	settings = TALL_SCREEN_SETTINGS,
	writing: { fontFamily, lines } = QUOTE_WRITING,
	moreHalo = 0,
}: {
	theme: Theme
	isTallScreen?: boolean
	settings?: QuoteSettings
	writing?: QuoteWriting
	// Layers added to each blur of the halo, where what is behind the words has less contrast.
	moreHalo?: number
}) {
	const { words, signature, halo } = TALL_SCREEN_COLORS[theme]
	return (
		<p
			// Drags, clicks and taps go through the words to the scene.
			className="pointer-events-none absolute whitespace-nowrap text-center"
			style={{ fontFamily, ...placeOfText(settings, isTallScreen) }}
		>
			<Line
				line={lines.first}
				color={words}
				haloColor={halo}
				moreHalo={moreHalo}
			/>
			<Line
				line={lines.second}
				color={words}
				haloColor={halo}
				moreHalo={moreHalo}
			/>
			<Line
				line={lines.signature}
				color={signature}
				haloColor={halo}
				moreHalo={moreHalo}
				// Its last letter has less empty space after it than those of the larger lines: without this
				// margin, it would end further than they do.
				className="mt-[0.4em] mr-[0.06em] text-right"
			/>
		</p>
	)
}
