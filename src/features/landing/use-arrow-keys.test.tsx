// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useArrowKeys } from "./use-arrow-keys"

const onTurn = vi.fn()
const onTilt = vi.fn()

function Page({ isActive = true }: { isActive?: boolean }) {
	useArrowKeys({ isActive, onTurn, onTilt })
	return (
		<>
			<button type="button">Pause</button>
			<button type="button" aria-haspopup="menu">
				Menu
			</button>
			<div role="radiogroup">
				<input type="radio" aria-label="Day" />
			</div>
			<input type="text" aria-label="Name" />
		</>
	)
}

// Returns whether the browser is left to do what it does with the key.
function press(
	target: Element,
	init: {
		key: string
		repeat?: boolean
		altKey?: boolean
		ctrlKey?: boolean
		metaKey?: boolean
		shiftKey?: boolean
	},
) {
	const event = createEvent.keyDown(target, init)
	fireEvent(target, event)
	return !event.defaultPrevented
}

afterEach(() => {
	cleanup()
	vi.clearAllMocks()
})

describe("useArrowKeys", () => {
	it.each([
		{ key: "ArrowLeft", asked: onTurn, other: onTilt, step: -1 },
		{ key: "ArrowRight", asked: onTurn, other: onTilt, step: 1 },
		{ key: "ArrowUp", asked: onTilt, other: onTurn, step: 1 },
		{ key: "ArrowDown", asked: onTilt, other: onTurn, step: -1 },
	])(
		"asks for one step with $key (AC2.1, AC2.2)",
		({ key, asked, other, step }) => {
			render(<Page />)

			const isLeftToBrowser = press(document.body, { key })

			expect(asked.mock.calls).toEqual([[step]])
			expect(other).not.toHaveBeenCalled()
			// Otherwise the page would scroll too.
			expect(isLeftToBrowser).toBe(false)
		},
	)

	it("works while a control that has no use for the arrow keys has the focus (AC2.1)", () => {
		const { getByRole } = render(<Page />)

		press(getByRole("button", { name: "Pause" }), { key: "ArrowRight" })

		expect(onTurn).toHaveBeenCalledOnce()
	})

	it.each(["Day", "Name"])(
		"leaves the arrow keys to the control %s (AC2.3)",
		(name) => {
			const { getByLabelText } = render(<Page />)

			expect(press(getByLabelText(name), { key: "ArrowRight" })).toBe(true)
			expect(press(getByLabelText(name), { key: "ArrowUp" })).toBe(true)

			expect(onTurn).not.toHaveBeenCalled()
			expect(onTilt).not.toHaveBeenCalled()
		},
	)

	it("leaves only the up and down keys to the button of a menu (AC2.3)", () => {
		const { getByRole } = render(<Page />)
		const menu = getByRole("button", { name: "Menu" })

		press(menu, { key: "ArrowDown" })
		press(menu, { key: "ArrowRight" })

		expect(onTilt).not.toHaveBeenCalled()
		expect(onTurn).toHaveBeenCalledOnce()
	})

	it.each(["altKey", "ctrlKey", "metaKey", "shiftKey"])(
		"leaves an arrow with %s to the browser (AC2.4)",
		(modifier) => {
			render(<Page />)

			expect(press(document.body, { key: "ArrowLeft", [modifier]: true })).toBe(
				true,
			)

			expect(onTurn).not.toHaveBeenCalled()
		},
	)

	it("takes a key held down as one press", () => {
		render(<Page />)

		press(document.body, { key: "ArrowRight" })
		press(document.body, { key: "ArrowRight", repeat: true })

		expect(onTurn).toHaveBeenCalledOnce()
	})

	it("does nothing with another key, nor while there is no view to move", () => {
		const { rerender } = render(<Page />)
		expect(press(document.body, { key: "Enter" })).toBe(true)

		rerender(<Page isActive={false} />)
		expect(press(document.body, { key: "ArrowRight" })).toBe(true)

		expect(onTurn).not.toHaveBeenCalled()
		expect(onTilt).not.toHaveBeenCalled()
	})
})
