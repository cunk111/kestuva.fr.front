// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render } from "@/i18n/testing/render"
import { PortholeSignIn, type SignInPhase } from "./porthole-sign-in"

const router = vi.hoisted(() => ({ back: vi.fn(), replace: vi.fn() }))
const session = vi.hoisted(() => ({
	user: undefined as { name: string } | null | undefined,
	setUser: vi.fn(),
}))
vi.mock("@/features/session/session-provider", () => ({
	useSession: () => session,
}))
vi.mock("next/navigation", () => ({ useRouter: () => router }))

const screenElement = createRef<HTMLDivElement>()
const SignIn = ({
	comesFromIsland = true,
	phase = "open",
}: {
	comesFromIsland?: boolean
	phase?: SignInPhase
}) => (
	<PortholeSignIn
		phase={phase}
		screen={screenElement}
		comesFromIsland={comesFromIsland}
	/>
)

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
		render(<SignIn />)

		expect(screen.queryByRole("heading", { level: 1 })).not.toBeNull()
		expect(screen.queryByText(/^Sign in to .*\.$/)).not.toBeNull()
		expect(screen.queryByLabelText("Email")).not.toBeNull()
		expect(screen.queryByLabelText("Password")).not.toBeNull()
		expect(screen.queryByRole("button", { name: "Sign in" })).not.toBeNull()
	})

	it("gives the focus to its title (AC5.2)", () => {
		render(<SignIn />)

		expect(document.activeElement?.tagName).toBe("H1")
	})

	it.each(WAYS_BACK)(
		"goes back in the history with $way, for a Visitor who came from the island (AC4.1, AC4.3)",
		({ leave }) => {
			render(<SignIn />)

			leave()

			expect(router.back).toHaveBeenCalledTimes(1)
			expect(router.replace).not.toHaveBeenCalled()
		},
	)

	it.each(WAYS_BACK)(
		"goes to the island with $way, for a Visitor who opened the address directly (AC4.1)",
		({ leave }) => {
			render(<SignIn comesFromIsland={false} />)

			leave()

			expect(router.replace.mock.calls).toEqual([["/"]])
			expect(router.back).not.toHaveBeenCalled()
		},
	)

	it("goes back only once, however many times Escape is pressed (AC4.3)", () => {
		render(<SignIn />)

		pressEscape()
		pressEscape()

		expect(router.back).toHaveBeenCalledTimes(1)
	})

	it("goes back to the island once the User is signed in (spec 009, AC1.1)", () => {
		const { rerender } = render(<SignIn />)
		session.user = null
		rerender(<SignIn />)
		expect(router.back).not.toHaveBeenCalled()

		session.user = { name: "Ada" }
		rerender(<SignIn />)

		expect(router.back).toHaveBeenCalledTimes(1)
	})

	it("sends a User back to the island when Forward brings them here (spec 009, AC1.6)", () => {
		session.user = { name: "Ada" }

		render(<SignIn comesFromIsland={false} />)

		expect(router.replace.mock.calls).toEqual([["/"]])
	})

	it("waits for the end of the trip to give the focus and the form (AC5.2)", () => {
		const { rerender } = render(<SignIn phase="opening" />)
		const form = screen.getByLabelText("Email").closest("section")
		expect(document.activeElement).toBe(document.body)
		expect(form?.hasAttribute("inert")).toBe(true)

		rerender(<SignIn phase="open" />)

		expect(document.activeElement?.tagName).toBe("H1")
		expect(form?.hasAttribute("inert")).toBe(false)
	})

	it("can be left in the middle of the trip (AC4.1)", () => {
		render(<SignIn phase="opening" />)

		press("Back to the island")

		expect(router.back).toHaveBeenCalledTimes(1)
	})

	it.each(["closing", "entering"] as const)(
		"cannot be used on the way back, then can be left again, when %s (AC4.1)",
		(way) => {
			const { container, rerender } = render(<SignIn />)
			pressEscape()
			rerender(<SignIn phase={way} />)
			expect(container.firstElementChild?.hasAttribute("inert")).toBe(true)
			pressEscape()
			expect(router.back).toHaveBeenCalledTimes(1)

			rerender(<SignIn phase="opening" />)
			pressEscape()

			expect(router.back).toHaveBeenCalledTimes(2)
		},
	)
})
