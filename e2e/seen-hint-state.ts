import { SEEN_HINT_KEY } from "../src/features/landing/seen-hint"

// A browser that has already shown the hint of the first visit, for the tests and the pictures that
// are not about it: it would go away in the middle of them.
export function seenHintState(site: string) {
	return {
		cookies: [],
		origins: [
			{
				origin: new URL(site).origin,
				localStorage: [{ name: SEEN_HINT_KEY, value: "true" }],
			},
		],
	}
}
