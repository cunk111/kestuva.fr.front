import { useEffect, useRef } from "react"

const USES_ARROWS = "input, select, textarea, [role=radiogroup], [role=menu]"
// The button of a menu opens it with the up and down arrows only.
const USES_VERTICAL_ARROWS = "[aria-haspopup]"

const STEPS: ReadonlyMap<string, { turn: number; tilt: number }> = new Map([
	["ArrowLeft", { turn: -1, tilt: 0 }],
	["ArrowRight", { turn: 1, tilt: 0 }],
	["ArrowUp", { turn: 0, tilt: 1 }],
	["ArrowDown", { turn: 0, tilt: -1 }],
])

// The same as dragging the Graphic Scene, for those who use the keyboard: left and right turn the
// view, up and down tilt it, wherever the focus is, except on a control that uses the arrows itself.
export function useArrowKeys({
	isActive,
	onTurn,
	onTilt,
}: {
	isActive: boolean
	// Steps to the right; a step to the left is -1.
	onTurn: (steps: number) => void
	// Steps up; a step down is -1.
	onTilt: (steps: number) => void
}) {
	const report = useRef({ onTurn, onTilt })
	report.current = { onTurn, onTilt }

	useEffect(() => {
		if (!isActive) {
			return
		}
		function press(event: KeyboardEvent) {
			const step = STEPS.get(event.key)
			const isTaken =
				event.target instanceof Element &&
				(event.target.closest(USES_ARROWS) !== null ||
					(step?.tilt !== 0 &&
						event.target.closest(USES_VERTICAL_ARROWS) !== null))
			// With these keys, the arrows belong to the browser: Alt and left goes back, for example.
			const isShortcut =
				event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
			if (step === undefined || isTaken || isShortcut) {
				return
			}
			event.preventDefault()
			// A key held down repeats many times a second: the steps would pile up long after its release.
			if (event.repeat) {
				return
			}
			if (step.turn !== 0) {
				report.current.onTurn(step.turn)
			} else {
				report.current.onTilt(step.tilt)
			}
		}
		window.addEventListener("keydown", press)
		return () => window.removeEventListener("keydown", press)
	}, [isActive])
}
