// Kept by the browser, not on the User: a Visitor has no identity (plan 006, D9).
export const SEEN_HINT_KEY = "hasSeenViewHint"

// A browser can deny its storage, or have no room left. The hint is then shown at each visit.
export function hasSeenViewHint(): boolean {
	try {
		return localStorage.getItem(SEEN_HINT_KEY) !== null
	} catch {
		return false
	}
}

export function rememberViewHint() {
	try {
		localStorage.setItem(SEEN_HINT_KEY, "true")
	} catch {
		// Nothing depends on it but the hint itself.
	}
}
