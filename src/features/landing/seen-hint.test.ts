// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { hasSeenViewHint, rememberViewHint } from "./seen-hint"

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
	localStorage.clear()
})

describe("the memory of the hint", () => {
	it("is empty at the first visit, and lasts once written (AC3.7)", () => {
		expect(hasSeenViewHint()).toBe(false)

		rememberViewHint()

		expect(hasSeenViewHint()).toBe(true)
		expect(localStorage.getItem("hasSeenViewHint")).toBe("true")
	})

	it("stays empty, without an error, when the browser has no room or refuses to store", () => {
		const refuse = () => {
			throw new DOMException("Refused", "QuotaExceededError")
		}
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse)
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse)

		expect(() => rememberViewHint()).not.toThrow()
		expect(hasSeenViewHint()).toBe(false)
	})

	it("stays empty, without an error, when the browser denies access to its storage", () => {
		vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
			throw new DOMException("Denied", "SecurityError")
		})

		expect(() => rememberViewHint()).not.toThrow()
		expect(hasSeenViewHint()).toBe(false)
	})
})
