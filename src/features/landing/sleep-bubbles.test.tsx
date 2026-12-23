// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { SleepBubbles } from "./sleep-bubbles"

describe("SleepBubbles", () => {
	afterEach(cleanup)

	it("draws four letters, each on its own path and already at its own age", () => {
		const { container } = render(<SleepBubbles />)
		const letters = Array.from(container.querySelectorAll("span"))
		const distinct = (read: (style: CSSStyleDeclaration) => string) =>
			new Set(letters.map((letter) => read(letter.style))).size

		expect(letters).toHaveLength(4)
		expect(container.querySelectorAll("span > svg")).toHaveLength(4)
		expect(distinct((style) => style.animationDelay)).toBe(4)
		expect(
			distinct(
				(style) =>
					style.getPropertyValue("--sleep-bubble-x") +
					style.getPropertyValue("--sleep-bubble-y"),
			),
		).toBe(4)
	})

	it("is the same on every render, so the server and the browser agree", () => {
		const once = render(<SleepBubbles />).container.innerHTML
		cleanup()

		expect(render(<SleepBubbles />).container.innerHTML).toBe(once)
	})
})
