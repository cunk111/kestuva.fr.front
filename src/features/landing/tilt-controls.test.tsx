// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TiltControls } from "./tilt-controls"

function buttonNamed(name: string) {
	const button = screen.queryByRole("button", { name })
	expect(button).not.toBeNull()
	return button
}

function press(button: HTMLElement | null) {
	if (button !== null) {
		fireEvent.click(button)
	}
}

describe("TiltControls", () => {
	afterEach(cleanup)

	it.each([
		{ name: "Tilt view up", steps: 1 },
		{ name: "Tilt view down", steps: -1 },
	])('"$name" asks for one step that way (AC4.3, AC4.4)', ({ name, steps }) => {
		const onTilt = vi.fn()
		render(<TiltControls onTilt={onTilt} />)

		press(buttonNamed(name))

		expect(onTilt.mock.calls).toEqual([[steps]])
	})

	it.each([
		{ limit: "highest", blocked: "Tilt view up", free: "Tilt view down" },
		{ limit: "lowest", blocked: "Tilt view down", free: "Tilt view up" },
	] as const)(
		"at the $limit height, $blocked is aria-disabled and does nothing, but keeps the focus (D13)",
		({ limit, blocked, free }) => {
			const onTilt = vi.fn()
			render(<TiltControls onTilt={onTilt} limit={limit} />)

			const button = buttonNamed(blocked)
			expect(button?.getAttribute("aria-disabled")).toBe("true")
			expect(button?.hasAttribute("disabled")).toBe(false)
			button?.focus()
			expect(document.activeElement).toBe(button)
			press(button)
			expect(onTilt).not.toHaveBeenCalled()

			expect(buttonNamed(free)?.getAttribute("aria-disabled")).not.toBe("true")
		},
	)
})
