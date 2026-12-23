"use client"

import { Toggle } from "@/components/ui/toggle"

type PauseToggleProps = {
	isPaused: boolean
	onPausedChange: (isPaused: boolean) => void
}

// The name stays the same in both states: "pressed" is what tells that the scene is paused. The
// picture changes with it, so the state is not shown by colour alone (WCAG 1.4.1). The focus line
// is inside the button: around it, it would be dark on a dark sky at Night.
export function PauseToggle({ isPaused, onPausedChange }: PauseToggleProps) {
	return (
		<Toggle
			aria-label="Pause animation"
			pressed={isPaused}
			onPressedChange={(pressed) => onPausedChange(pressed)}
			className="size-10 rounded-xl bg-white p-0 text-slate-900 shadow-md hover:bg-slate-100 focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-slate-900 focus-visible:outline-solid focus-visible:-outline-offset-4 aria-pressed:bg-slate-100"
		>
			<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
				<path d={isPaused ? "M4 2l10 6-10 6z" : "M3 2h4v12H3zM9 2h4v12H9z"} />
			</svg>
		</Toggle>
	)
}
