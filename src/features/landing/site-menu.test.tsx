// @vitest-environment jsdom
import {
	act,
	cleanup,
	fireEvent,
	screen,
	waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render } from "@/i18n/testing/render"
import { SiteMenu } from "./site-menu"

const session = vi.hoisted(() => ({
	user: undefined as { name: string } | null | undefined,
	setUser: vi.fn(),
}))
vi.mock("@/features/session/session-provider", () => ({
	useSession: () => session,
}))

const menuButton = () => screen.getByRole("button", { name: "Menu" })

const FAILURE = "You are still signed in. Try again."

const entries = async () =>
	(await screen.findAllByRole("menuitem")).map((entry) => entry.textContent)

// Says when the site answers, and what.
function holdAnswer() {
	let answer = (_status: number) => {}
	const fetch = vi.fn<(request: Request) => Promise<Response>>(
		() =>
			new Promise((resolve) => {
				answer = (status) => resolve(new Response(null, { status }))
			}),
	)
	vi.stubGlobal("fetch", fetch)
	return {
		fetch,
		answer: (status: number) => act(async () => answer(status)),
	}
}

describe("Menu", () => {
	beforeEach(() => {
		session.user = null
		session.setUser.mockClear()
	})
	afterEach(() => {
		cleanup()
		vi.unstubAllGlobals()
	})

	it("has one entry, which leads to the sign-in (AC1.2)", async () => {
		render(<SiteMenu takesFocus={false} />)
		expect(screen.queryByRole("menu")).toBeNull()

		fireEvent.click(menuButton())

		expect(await entries()).toEqual(["Sign in"])
		expect(screen.getByRole("menuitem").getAttribute("href")).toBe("/sign-in")
	})

	it("takes the focus only when the Visitor comes back (AC5.2)", () => {
		const { unmount } = render(<SiteMenu takesFocus={false} />)
		expect(document.activeElement).toBe(document.body)
		unmount()

		render(<SiteMenu takesFocus />)

		expect(document.activeElement).toBe(menuButton())
	})

	it("has no entry to choose until it knows who is there (plan 009, D6)", async () => {
		session.user = undefined
		render(<SiteMenu takesFocus={false} />)

		fireEvent.click(menuButton())

		const [entry, ...others] = await screen.findAllByRole("menuitem")
		expect(entry?.textContent).toBe("One moment…")
		expect(entry?.ariaDisabled).toBe("true")
		expect(others).toEqual([])
	})

	describe("of a signed-in User", () => {
		async function open() {
			session.user = { name: "Ada" }
			render(<SiteMenu takesFocus={false} />)
			fireEvent.click(menuButton())
			await screen.findByRole("menu")
		}

		it('has their name and "Sign out", and no "Sign in" (AC3.1)', async () => {
			await open()

			expect(screen.queryByRole("group", { name: "Ada" })).not.toBeNull()
			expect(await entries()).toEqual(["Sign out"])
		})

		it("signs them out, says so and closes (AC3.2)", async () => {
			const site = holdAnswer()
			await open()

			fireEvent.click(screen.getByRole("menuitem"))
			expect(await entries()).toEqual(["Signing out…"])
			fireEvent.click(screen.getByRole("menuitem"))
			expect(site.fetch).toHaveBeenCalledOnce()
			expect(session.setUser).not.toHaveBeenCalled()
			await site.answer(204)

			expect(session.setUser).toHaveBeenCalledExactlyOnceWith(null)
			await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
			expect(screen.getByRole("alert").textContent).toBe("You are signed out.")
		})

		it("says when they could not be signed out, and lets them try again (plan 009, D13)", async () => {
			const site = holdAnswer()
			await open()

			fireEvent.click(screen.getByRole("menuitem"))
			await site.answer(502)

			expect(session.setUser).not.toHaveBeenCalled()
			expect(screen.getByRole("alert").textContent).toBe(FAILURE)
			expect(screen.getByRole("menu").textContent).toContain(FAILURE)
			expect(await entries()).toEqual(["Sign out"])
			fireEvent.click(screen.getByRole("menuitem"))
			expect(site.fetch).toHaveBeenCalledTimes(2)
		})

		it("opens again to say so when it was closed in the meantime (plan 009, D13)", async () => {
			const site = holdAnswer()
			await open()
			fireEvent.click(screen.getByRole("menuitem"))
			fireEvent.click(menuButton())
			await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())

			await site.answer(502)

			expect((await screen.findByRole("menu")).textContent).toContain(FAILURE)
		})
	})
})
