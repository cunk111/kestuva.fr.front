"use client"

import { Button } from "@/components/ui/button"

const CONTROLS = [
	{ name: "Turn view left", steps: -1, arrow: "M13 8H3M7 4L3 8l4 4" },
	{ name: "Turn view right", steps: 1, arrow: "M3 8h10M9 4l4 4-4 4" },
] as const

type RotationControlsProps = {
	// Steps to the right; a step to the left is -1.
	onTurn: (steps: number) => void
}

// The same as dragging the Graphic Scene sideways, for those who cannot drag (WCAG 2.5.7).
// The focus line is inside the button, as on the Pause toggle.
export function RotationControls({ onTurn }: RotationControlsProps) {
	return (
		<div className="flex gap-2">
			{CONTROLS.map(({ name, steps, arrow }) => (
				<Button
					key={name}
					aria-label={name}
					onClick={() => onTurn(steps)}
					className="size-10 rounded-xl bg-white p-0 text-slate-900 shadow-md hover:bg-slate-100 focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-slate-900 focus-visible:outline-solid focus-visible:-outline-offset-4"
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
