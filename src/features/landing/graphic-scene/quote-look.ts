import { useSyncExternalStore } from "react"
import { FLIGHT_HEIGHT, FLIGHT_RADIUS } from "./motion"

// Throwaway trial: what the panel chooses for the quote. It lives outside React, so that moving a
// slider draws the quote again but not the whole scene.
export type QuoteLook = {
	isLowerCase: boolean
	facesCamera: boolean
	isHtml: boolean
	// The place of the font in QUOTE_FONTS.
	font: number
	// In percent of the size the trial started with.
	size: number
	// How far the first line alone is stretched upwards, in percent, at the same width.
	height: number
	// How far the HTML text is moved up, in percent: 100 is against the top of the screen.
	rise: number
	// How far the text in the scene stands behind the centre of the island, in scene units. Its size and
	// place on the screen stay the same in the starting view: only what passes before it changes.
	distance: number
	// How far it is moved to the right and up, in scene units.
	moveX: number
	moveY: number
	// Whether a red ray falls from the text in the scene to the sea.
	hasRay: boolean
	// Not about the quote, but tried in the same panel: how far from the centre of the island the
	// seaplane flies by Day, and how high, in scene units.
	seaplaneDistance: number
	seaplaneHeight: number
}

// The settings that Tom chose with the panel. On a wide screen, the words float in the scene.
const WIDE: QuoteLook = {
	isLowerCase: false,
	facesCamera: false,
	isHtml: false,
	font: 3,
	size: 150,
	height: 100,
	rise: 0,
	distance: 14,
	moveX: -8,
	moveY: -6,
	hasRay: false,
	seaplaneDistance: 22,
	seaplaneHeight: 8,
}
// On a phone, such words would go out of the screen: they lie over the scene instead.
const TALL: QuoteLook = {
	...WIDE,
	isHtml: true,
	rise: 50,
	seaplaneDistance: FLIGHT_RADIUS,
	seaplaneHeight: FLIGHT_HEIGHT,
}

// A phone held upright and turned on its side keeps the changes made to each.
const looks = { wide: WIDE, tall: TALL }
const listeners = new Set<() => void>()

const shapeOfScreen = () =>
	window.innerWidth < window.innerHeight ? "tall" : "wide"

export function changeQuoteLook(change: Partial<QuoteLook>) {
	const shape = shapeOfScreen()
	looks[shape] = { ...looks[shape], ...change }
	for (const listener of listeners) {
		listener()
	}
}

function subscribe(listener: () => void) {
	listeners.add(listener)
	window.addEventListener("resize", listener)
	return () => {
		listeners.delete(listener)
		window.removeEventListener("resize", listener)
	}
}

export function useQuoteLook() {
	return useSyncExternalStore(
		subscribe,
		() => looks[shapeOfScreen()],
		() => looks.wide,
	)
}

// Puts the text over the middle of the island and the seaplane at its height, which is also about that
// of the camera: the seaplane then passes behind the text, and half a turn later before it, at the
// same height on the screen. The camera stands higher on a phone, where it is farther.
export function flyAroundTheQuote() {
	changeQuoteLook({
		isHtml: false,
		facesCamera: true,
		distance: 0,
		moveX: 0,
		moveY: 0,
		seaplaneDistance: FLIGHT_RADIUS,
		seaplaneHeight: shapeOfScreen() === "tall" ? 21.5 : 11.2,
	})
}
