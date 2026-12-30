// @vitest-environment jsdom
import { act, cleanup, screen } from "@testing-library/react"
import { StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render } from "@/i18n/testing/render"
import { ViewHint } from "./view-hint"

// The lights have no name: they are hidden from screen readers.
const lights = () =>
	Array.from(document.querySelectorAll<HTMLElement>("[data-edge]"))
const hint = () => screen.queryByText(/near an edge to look around/i)

beforeEach(() => {
	vi.useFakeTimers()
})

afterEach(() => {
	cleanup()
	vi.useRealTimers()
	localStorage.clear()
})

describe("ViewHint", () => {
	it("goes away after 8 seconds (AC3.6)", () => {
		render(<ViewHint theme="Day" isPaused={false} />)
		expect(hint()).not.toBeNull()

		act(() => vi.advanceTimersByTime(7_900))
		expect(hint()).not.toBeNull()

		act(() => vi.advanceTimersByTime(100))
		expect(hint()).toBeNull()
	})

	it("is not shown again at the next visit (AC3.7)", () => {
		// React's strict mode, on in development, runs the effects twice: that is not a second visit.
		render(
			<StrictMode>
				<ViewHint theme="Day" isPaused={false} />
			</StrictMode>,
		)
		expect(hint()).not.toBeNull()
		cleanup()

		render(<ViewHint theme="Day" isPaused={false} />)
		expect(hint()).toBeNull()
	})

	it("lights the four edges, with an arrow in each, as long as the words are there (AC3.6)", () => {
		render(<ViewHint theme="Day" isPaused={false} />)
		expect(lights().map((light) => light.dataset.edge)).toEqual([
			"left",
			"top",
			"right",
			"bottom",
		])
		expect(lights().every((light) => light.querySelector("svg"))).toBe(true)

		act(() => vi.advanceTimersByTime(8_000))
		expect(lights()).toHaveLength(0)
	})

	it("has no moving light while the scene is paused, but keeps its words (WCAG 2.2.2)", () => {
		render(<ViewHint theme="Day" isPaused={true} />)

		expect(lights()).toHaveLength(0)
		expect(hint()).not.toBeNull()
	})

	it("is hidden from screen readers, which get the arrow keys from the name of the scene", () => {
		render(<ViewHint theme="Day" isPaused={false} />)

		for (const part of [hint(), ...lights()]) {
			expect(part?.closest("[aria-hidden=true]")).not.toBeNull()
		}
	})
})
