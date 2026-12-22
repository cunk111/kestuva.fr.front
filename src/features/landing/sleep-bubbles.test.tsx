// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SleepBubbles } from "./sleep-bubbles"

function letters(container: HTMLElement) {
	return Array.from(container.querySelectorAll("span"))
}

describe("SleepBubbles", () => {
	afterEach(() => {
		cleanup()
		vi.restoreAllMocks()
	})

	it("shows four z", () => {
		const { container } = render(<SleepBubbles />)

		expect(container.textContent).toBe("zzzz")
	})

	it("rolls every letter at random once mounted", () => {
		const random = vi.spyOn(Math, "random").mockReturnValue(0)
		const { container } = render(<SleepBubbles />)

		expect(random).toHaveBeenCalled()
		for (const letter of letters(container)) {
			expect(letter.style.getPropertyValue("--sleep-bubble-start-scale")).toBe(
				"0.55",
			)
		}
	})

	it("gives a dead letter a new random life, and leaves the others alone", () => {
		vi.spyOn(Math, "random").mockReturnValue(0)
		const { container } = render(<SleepBubbles />)
		const [, second, third] = letters(container)
		if (second === undefined || third === undefined) {
			throw new Error("Expected four letters.")
		}

		vi.spyOn(Math, "random").mockReturnValue(1)
		act(() => {
			fireEvent.animationEnd(second)
		})

		const after = letters(container)
		expect(after).toHaveLength(4)
		expect(after[1]?.style.getPropertyValue("--sleep-bubble-start-scale")).toBe(
			"1.35",
		)
		expect(after[1]?.style.animationDelay).toBe("0s")
		expect(after[2]).toBe(third)
	})
})
