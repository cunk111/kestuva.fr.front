"use client"

import { Toggle } from "@/components/ui/toggle"

type PauseToggleProps = {
	isPaused: boolean
	onPausedChange: (isPaused: boolean) => void
}

// The name stays the same in both states: "pressed" is what tells that the scene is paused. The
// picture changes with it, so the state is not shown by colour alone (WCAG 1.4.1).
export function PauseToggle({ isPaused, onPausedChange }: PauseToggleProps) {
	return (
		<Toggle
			aria-label="Pause animation"
			pressed={isPaused}
			onPressedChange={(pressed) => onPausedChange(pressed)}
			className="size-10 rounded-xl bg-white p-0 text-slate-900 shadow-md hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-900 aria-pressed:bg-slate-100"
		>
			<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
				<path d={isPaused ? "M4 2l10 6-10 6z" : "M3 2h4v12H3zM9 2h4v12H9z"} />
			</svg>
		</Toggle>
	)
}
