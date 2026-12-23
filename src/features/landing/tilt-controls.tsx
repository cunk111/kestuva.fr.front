"use client"

import { Button } from "@/components/ui/button"
import type { TiltLimit } from "./view-angle"

const CONTROLS = [
	{
		name: "Tilt view up",
		steps: 1,
		limit: "highest",
		arrow: "M8 13V3M4 7l4-4 4 4",
	},
	{
		name: "Tilt view down",
		steps: -1,
		limit: "lowest",
		arrow: "M8 3v10M4 9l4 4 4-4",
	},
] as const

type TiltControlsProps = {
	// Steps up; a step down is -1.
	onTilt: (steps: number) => void
	// The limit the view stands at, whose button can go no further.
	limit?: TiltLimit | undefined
}

// The same as dragging the Graphic Scene up or down with a mouse, for those who cannot drag, and
// on touch screens, where a vertical swipe scrolls the page (WCAG 2.5.7). At a limit, the button
// stays focusable and announces that it is disabled, so the focus is not lost (D13).
export function TiltControls({ onTilt, limit }: TiltControlsProps) {
	return (
		<div className="flex gap-2">
			{CONTROLS.map(({ name, steps, limit: stopsAt, arrow }) => (
				<Button
					key={name}
					aria-label={name}
					disabled={limit === stopsAt}
					focusableWhenDisabled
					onClick={() => onTilt(steps)}
					className="size-10 rounded-xl bg-white p-0 text-slate-900 shadow-md hover:bg-slate-100 focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-slate-900 focus-visible:outline-solid focus-visible:-outline-offset-4 data-disabled:text-slate-400 data-disabled:hover:bg-white"
				>
					<svg
						viewBox="0 0 16 16"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
						aria-hidden="true"
					>
						<path d={arrow} />
					</svg>
				</Button>
			))}
		</div>
	)
}
