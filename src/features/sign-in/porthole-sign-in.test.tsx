// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PortholeSignIn } from "./porthole-sign-in"

const router = vi.hoisted(() => ({ back: vi.fn(), replace: vi.fn() }))
const session = vi.hoisted(() => ({
	user: undefined as { name: string } | null | undefined,
	setUser: vi.fn(),
}))
vi.mock("@/features/session/session-provider", () => ({
	useSession: () => session,
}))
vi.mock("next/navigation", () => ({ useRouter: () => router }))

const press = (name: string) => screen.queryByRole("button", { name })?.click()
const pressEscape = () => fireEvent.keyDown(document.body, { key: "Escape" })

const WAYS_BACK = [
	{ way: "the close button", leave: () => press("Back to the island") },
	{ way: "Not now", leave: () => press("Not now") },
	{ way: "Escape", leave: pressEscape },
]

describe("PortholeSignIn", () => {
	beforeEach(() => {
		session.user = undefined
		router.back.mockClear()
		router.replace.mockClear()
	})
	afterEach(cleanup)

	it("has a title, a sentence and the form (AC3.1)", () => {
		render(<PortholeSignIn comesFromIsland />)

		expect(screen.queryByRole("heading", { level: 1 })).not.toBeNull()
		expect(screen.queryByText(/^Sign in to .*\.$/)).not.toBeNull()
		expect(screen.queryByLabelText("Email")).not.toBeNull()
		expect(screen.queryByLabelText("Password")).not.toBeNull()
		expect(screen.queryByRole("button", { name: "Sign in" })).not.toBeNull()
	})

	it("gives the focus to its title (AC5.2)", () => {
		render(<PortholeSignIn comesFromIsland />)

		expect(document.activeElement?.tagName).toBe("H1")
	})

	it.each(WAYS_BACK)(
		"goes back in the history with $way, for a Visitor who came from the island (AC4.1, AC4.3)",
		({ leave }) => {
			render(<PortholeSignIn comesFromIsland />)

			leave()

			expect(router.back).toHaveBeenCalledTimes(1)
			expect(router.replace).not.toHaveBeenCalled()
		},
	)

	it.each(WAYS_BACK)(
		"goes to the island with $way, for a Visitor who opened the address directly (AC4.1)",
		({ leave }) => {
			render(<PortholeSignIn comesFromIsland={false} />)

			leave()

			expect(router.replace.mock.calls).toEqual([["/"]])
			expect(router.back).not.toHaveBeenCalled()
		},
	)

	it("goes back only once, however many times Escape is pressed (AC4.3)", () => {
		render(<PortholeSignIn comesFromIsland />)

		pressEscape()
		pressEscape()

		expect(router.back).toHaveBeenCalledTimes(1)
	})

	it("goes back to the island once the User is signed in (spec 009, AC1.1)", () => {
		const { rerender } = render(<PortholeSignIn comesFromIsland />)
		session.user = null
		rerender(<PortholeSignIn comesFromIsland />)
		expect(router.back).not.toHaveBeenCalled()

		session.user = { name: "Ada" }
		rerender(<PortholeSignIn comesFromIsland />)

		expect(router.back).toHaveBeenCalledTimes(1)
	})

	it("sends a User back to the island when Forward brings them here (spec 009, AC1.6)", () => {
		session.user = { name: "Ada" }

		render(<PortholeSignIn comesFromIsland={false} />)

		expect(router.replace.mock.calls).toEqual([["/"]])
	})
})
