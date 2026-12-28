// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react"
import { StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ViewHint } from "./view-hint"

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
		render(<ViewHint />)
		expect(hint()).not.toBeNull()

		act(() => vi.advanceTimersByTime(7_900))
		expect(hint()).not.toBeNull()

		act(() => vi.advanceTimersByTime(100))
		expect(hint()).toBeNull()
	})

	it("is not shown again at the next visit (AC3.7)", () => {
		// React's strict mode, on in development, runs the effects twice: that is not a second visit.
		render(<ViewHint />, { wrapper: StrictMode })
		expect(hint()).not.toBeNull()
		cleanup()

		render(<ViewHint />)
		expect(hint()).toBeNull()
	})

	it("is hidden from screen readers, which get the arrow keys from the name of the scene", () => {
		render(<ViewHint />)

		expect(hint()?.closest("[aria-hidden=true]")).not.toBeNull()
	})
})
