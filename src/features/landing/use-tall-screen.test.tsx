// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useTallScreen } from "./use-tall-screen"

const listeners = new Set<() => void>()
const size = { width: 0, height: 0 }

// jsdom has no screen: this one knows the only question the hook may ask.
function answer(query: string) {
	expect(query).toBe("(max-aspect-ratio: 1/1)")
	return {
		matches: size.width <= size.height,
		addEventListener: (_: string, listener: () => void) =>
			listeners.add(listener),
		removeEventListener: (_: string, listener: () => void) =>
			listeners.delete(listener),
	}
}

function resize(width: number, height: number) {
	Object.assign(size, { width, height })
	for (const listener of listeners) {
		listener()
	}
}

describe("useTallScreen", () => {
	beforeEach(() => {
		vi.stubGlobal("matchMedia", answer)
	})
	afterEach(() => {
		cleanup()
		vi.unstubAllGlobals()
	})

	it.each([
		{ shape: "a portrait screen", width: 390, height: 844, isTall: true },
		{ shape: "a square screen", width: 800, height: 800, isTall: true },
		{ shape: "a landscape screen", width: 844, height: 390, isTall: false },
	])(
		"says $isTall for $shape (spec 005, AC3.1)",
		({ width, height, isTall }) => {
			resize(width, height)
			const { result } = renderHook(() => useTallScreen())

			expect(result.current).toBe(isTall)
		},
	)

	it("changes when the phone is turned, there and back (spec 005, AC3.3)", () => {
		resize(390, 844)
		const { result, unmount } = renderHook(() => useTallScreen())
		const answers = [result.current]

		act(() => resize(844, 390))
		answers.push(result.current)
		act(() => resize(390, 844))
		answers.push(result.current)

		expect(answers).toEqual([true, false, true])
		unmount()
		expect(listeners.size).toBe(0)
	})
})
