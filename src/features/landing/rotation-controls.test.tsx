// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { RotationControls } from "./rotation-controls"

describe("RotationControls", () => {
	afterEach(cleanup)

	it.each([
		{ name: "Turn view left", steps: -1 },
		{ name: "Turn view right", steps: 1 },
	])('"$name" asks for one step that way (AC6.4, AC6.5)', ({ name, steps }) => {
		const onTurn = vi.fn()
		render(<RotationControls onTurn={onTurn} />)

		const button = screen.queryByRole("button", { name })
		expect(button).not.toBeNull()
		if (button !== null) {
			fireEvent.click(button)
		}

		expect(onTurn.mock.calls).toEqual([[steps]])
	})
})
