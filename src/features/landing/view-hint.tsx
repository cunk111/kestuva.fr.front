import { useEffect, useState } from "react"
import { hasSeenViewHint, rememberViewHint } from "./seen-hint"
import type { Theme } from "./theme/theme"

// Tom adjusts this time by eye (plan 006, D8).
const SHOWN_MS = 8_000

// One line above the toggles, at the first visit only. Only drawn in the browser, once the scene is
// ready, so it can read what the browser remembers at once. It lets clicks through to the scene, and
// screen readers skip it: the name of the scene tells them about the arrow keys (D6).
export function ViewHint(_props: { theme: Theme; isPaused: boolean }) {
	const [isShown, setIsShown] = useState(() => !hasSeenViewHint())

	useEffect(() => {
		if (!isShown) {
			return
		}
		rememberViewHint()
		const timer = setTimeout(() => setIsShown(false), SHOWN_MS)
		return () => clearTimeout(timer)
	}, [isShown])

	if (!isShown) {
		return null
	}
	return (
		<p
			aria-hidden="true"
			className="pointer-events-none absolute bottom-full left-1/2 mb-2 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl bg-white px-3 py-1.5 text-center text-slate-900 text-sm shadow-md lg:right-0 lg:left-auto lg:translate-x-0"
		>
			<span className="hidden pointer-coarse:inline">
				Tap near an edge to look around
			</span>
			<span className="pointer-coarse:hidden">
				Click near an edge or use the arrow keys to look around
			</span>
		</p>
	)
}
