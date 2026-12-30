// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { SiteMenu } from "./site-menu"

const menuButton = () => screen.getByRole("button", { name: "Menu" })

describe("Menu", () => {
	afterEach(cleanup)

	it("has one entry, which leads to the sign-in (AC1.2)", async () => {
		render(<SiteMenu takesFocus={false} />)
		expect(screen.queryByRole("menu")).toBeNull()

		fireEvent.click(menuButton())

		const entries = await screen.findAllByRole("menuitem")
		expect(entries.map((entry) => entry.textContent)).toEqual(["Sign in"])
		expect(entries[0]?.getAttribute("href")).toBe("/sign-in")
	})

	it("takes the focus only when the Visitor comes back (AC5.2)", () => {
		const { unmount } = render(<SiteMenu takesFocus={false} />)
		expect(document.activeElement).toBe(document.body)
		unmount()

		render(<SiteMenu takesFocus />)

		expect(document.activeElement).toBe(menuButton())
	})
})
