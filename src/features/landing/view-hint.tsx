import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import type { Theme } from "@/features/theme/theme"
import { EdgeHalo } from "./edge-halo"
import { hasSeenViewHint, rememberViewHint } from "./seen-hint"

// Tom adjusts this time by eye (plan 006, D8).
const SHOWN_MS = 8_000

// At the first visit only: one line above the toggles, and a light on each edge. Only drawn in the
// browser, once the scene is ready, so it can read what the browser remembers at once. It lets clicks
// through to the scene, and screen readers skip it: the name of the scene tells them about the arrow
// keys (D6).
export function ViewHint({
	theme,
	isPaused,
}: {
	theme: Theme
	// The Pause toggle stops the lights too: they move for more than 5 seconds (WCAG 2.2.2).
	isPaused: boolean
}) {
	const t = useTranslations("Landing")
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
		<>
			{!isPaused && <EdgeHalo theme={theme} />}
			<p
				aria-hidden="true"
				// Above the toggles, which are 3.25rem high and 1.5rem from the bottom. With a mouse, a little
				// higher: the name of a Theme shows in between (plan 008, D10).
				className="glass-blur inset-ring-[1.5px] inset-ring-glass-edge pointer-events-none absolute bottom-28 pointer-coarse:bottom-22 left-1/2 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-glass-reading px-4 py-2 text-center text-[0.9375rem] text-glass-ink shadow-lg lg:right-4 lg:left-auto lg:translate-x-0"
			>
				<span className="hidden pointer-coarse:inline">{t("touchHint")}</span>
				<span className="pointer-coarse:hidden">{t("mouseHint")}</span>
			</p>
		</>
	)
}
