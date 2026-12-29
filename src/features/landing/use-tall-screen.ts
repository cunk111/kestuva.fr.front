import { useSyncExternalStore } from "react"

// At most as wide as it is tall: the rule that also chooses the tall Fallback picture. A phone on its
// side is wide, and has room for the words of the Quote beside the volcano (plan 005, D6).
export const TALL_SCREEN = "(max-aspect-ratio: 1/1)"

function subscribe(onChange: () => void) {
	const query = window.matchMedia(TALL_SCREEN)
	query.addEventListener("change", onChange)
	return () => query.removeEventListener("change", onChange)
}

// Follows the screen when the Visitor turns their phone, without a reload.
export function useTallScreen() {
	return useSyncExternalStore(
		subscribe,
		() => window.matchMedia(TALL_SCREEN).matches,
		// The server does not know the screen, and shows no Quote.
		() => false,
	)
}
