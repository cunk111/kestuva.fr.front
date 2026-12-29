import type { Theme } from "../theme/theme"
import { quoteFont } from "./quote-font"
import {
	FIRST_LINE,
	type QuoteLine,
	SECOND_LINE,
	SIGNATURE,
	TALL_SCREEN_COLORS,
} from "./quote-words"

function Line({
	line: { text, size, outline, halo },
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
			}}
		>
			{text}
		</span>
	)
}

// The Quote as text of the page, above the island of a tall screen. It stays at its place when the
// view turns.
export function QuoteText({
	theme,
	moreHalo = 0,
}: {
	theme: Theme
	// Layers added to each blur of the halo, where what is behind the words has less contrast.
	moreHalo?: number
}) {
	const { words, signature, halo } = TALL_SCREEN_COLORS[theme]
	return (
		<p
			// Drags, clicks and taps go through the words to the scene. The size of its letters is the
			// width of the Quote: a third of the height of the screen, which the island follows too, but
			// never more than the width of the screen.
			className={`${quoteFont.className} pointer-events-none absolute top-[calc(19.1%+2rem)] left-[max(38.2%,min(16.5dvh,50vw-1rem)+1rem)] -translate-x-1/2 -translate-y-1/4 whitespace-nowrap text-center text-[length:min(33dvh,100vw-2rem)]`}
		>
			<Line
				line={FIRST_LINE}
				color={words}
				haloColor={halo}
				moreHalo={moreHalo}
			/>
			<Line
				line={SECOND_LINE}
				color={words}
				haloColor={halo}
				moreHalo={moreHalo}
			/>
			<Line
				line={SIGNATURE}
				color={signature}
				haloColor={halo}
				moreHalo={moreHalo}
				// Its last letter has less empty space after it than those of the larger lines: without this
				// margin, it would end 2 pixels further than they do.
				className="mt-[0.4em] mr-[0.09em] text-right"
			/>
		</p>
	)
}
