import type { Theme } from "../theme/theme"
import { quoteFont } from "./quote-font"
import {
	FIRST_LINE,
	type QuoteLine,
	SECOND_LINE,
	SIGNATURE,
	TALL_SCREEN_COLORS,
} from "./quote-words"

// A blur of thin letters is faint: many layers of it make a halo that can be seen.
function haloOf(color: string, blurs: Readonly<Record<string, number>>) {
	return Object.entries(blurs)
		.flatMap(([blur, layers]) =>
			Array.from({ length: layers }, () => `0 0 ${blur} ${color}`),
		)
		.join(", ")
}

function Line({
	line: { text, size, outline },
	color,
	halo,
	className = "",
}: {
	line: QuoteLine
	color: string
	halo: string
	className?: string
}) {
	return (
		<span
			className={`block leading-none ${className}`}
			style={{
				fontSize: `${size}em`,
				WebkitTextStroke: `${outline}em`,
				color,
				textShadow: halo,
			}}
		>
			{text}
		</span>
	)
}

// The Quote as text of the page, above the island of a tall screen. It stays at its place when the
// view turns.
export function QuoteText({ theme }: { theme: Theme }) {
	const { words, signature, halo } = TALL_SCREEN_COLORS[theme]
	return (
		<p
			// Drags, clicks and taps go through the words to the scene. The size of its letters is the
			// width of the Quote: a third of the height of the screen, which the island follows too, but
			// never more than the width of the screen.
			className={`${quoteFont.className} pointer-events-none absolute top-[calc(19.1%+2rem)] left-[max(38.2%,min(16.5dvh,50vw-1rem)+1rem)] -translate-x-1/2 -translate-y-1/4 whitespace-nowrap text-center text-[length:min(33dvh,100vw-2rem)]`}
		>
			{/* Just enough halo for the contrast of WCAG 2.2 AA: 3 to 1 for these two lines, which are
			    large, and 4.5 to 1 for the signature (plan 005, D10). */}
			<Line
				line={FIRST_LINE}
				color={words}
				halo={haloOf(halo, { "0.25em": 3 })}
			/>
			<Line
				line={SECOND_LINE}
				color={words}
				halo={haloOf(halo, { "0.25em": 5 })}
			/>
			<Line
				line={SIGNATURE}
				color={signature}
				halo={haloOf(halo, { "0.12em": 4, "0.3em": 8 })}
				// Its last letter has less empty space after it than those of the larger lines: without this
				// margin, it would end 2 pixels further than they do.
				className="mt-[0.4em] mr-[0.09em] text-right"
			/>
		</p>
	)
}
