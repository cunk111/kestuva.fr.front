import { useSyncExternalStore } from "react"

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
}

let look: QuoteLook = {
	isLowerCase: false,
	facesCamera: false,
	isHtml: false,
	font: 0,
	size: 100,
	height: 100,
	rise: 0,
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
