import type { CSSProperties } from "react"

// The same "z" as above the hut at Night: buildLetter, in graphic-scene/sleep-bubbles.tsx.
const LETTER = "M-.42-.5H.42V-.3L-.12 .3H.42V.5H-.42V.3L.12-.3H-.42Z"

// Where each letter vanishes, from the centre of the spinner. Fixed, so that the server and the
// browser draw the same thing.
const PATHS = [
	{ x: "2.3rem", y: "-4.3rem" },
	{ x: "1.6rem", y: "-4.5rem" },
	{ x: "2.7rem", y: "-4rem" },
	{ x: "1.9rem", y: "-4.4rem" },
]

// Also in the animate-sleep-bubble class, in globals.css.
const LIFE_SECONDS = 6

function styleOf({ x, y }: (typeof PATHS)[number], index: number) {
	const style: CSSProperties = {
		"--sleep-bubble-x": x,
		"--sleep-bubble-y": y,
		// Negative, as if the letters had been rising for a while: all four are there at once. They
		// follow one another a quarter of a life apart.
		animationDelay: `${-((index + 0.5) / PATHS.length) * LIFE_SECONDS}s`,
	}
	return style
}

// Only CSS moves the letters (D17): JavaScript is busy while the Graphic Scene starts.
export function SleepBubbles() {
	return PATHS.map((path, index) => (
		// The animation is on the span, not on the svg: browsers move an svg from the page's main
		// thread, the one that JavaScript keeps busy.
		<span
			key={path.x}
			className="absolute top-1/2 left-1/2 -mt-2 -ml-2 size-4 animate-sleep-bubble"
			style={styleOf(path, index)}
		>
			<svg viewBox="-.5 -.5 1 1" fill="currentColor" aria-hidden="true">
				<path d={LETTER} />
			</svg>
		</span>
	))
}
