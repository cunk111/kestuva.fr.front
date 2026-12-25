import { useSyncExternalStore } from "react"
import { FLIGHT_RADIUS } from "./motion"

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

// The settings that Tom chose with the panel.
let look: QuoteLook = {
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
const listeners = new Set<() => void>()

export function changeQuoteLook(change: Partial<QuoteLook>) {
	look = { ...look, ...change }
	for (const listener of listeners) {
		listener()
	}
}

function subscribe(listener: () => void) {
	listeners.add(listener)
	return () => {
		listeners.delete(listener)
	}
}

export function useQuoteLook() {
	return useSyncExternalStore(
		subscribe,
		() => look,
		() => look,
	)
}

// Puts the text over the middle of the island and the seaplane at its height, which is also about that
// of the camera: the seaplane then passes behind the text, and half a turn later before it, at the
// same height on the screen. The camera stands higher on a phone, where it is farther.
export function flyAroundTheQuote() {
	const isPortrait = window.innerWidth < window.innerHeight
	changeQuoteLook({
		isHtml: false,
		facesCamera: true,
		distance: 0,
		moveX: 0,
		moveY: 0,
		seaplaneDistance: FLIGHT_RADIUS,
		seaplaneHeight: isPortrait ? 21.5 : 11.2,
	})
}
