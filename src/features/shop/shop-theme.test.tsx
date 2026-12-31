// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { Theme } from "@/features/theme/theme"
import { render } from "@/i18n/testing/render"
import { ShopTheme } from "./shop-theme"

const site = vi.hoisted(() => ({
	siteTheme: undefined as { theme: Theme } | undefined,
}))
vi.mock("@/features/theme/theme-provider", () => ({ useTheme: () => site }))

describe("ShopTheme", () => {
	beforeEach(() => {
		site.siteTheme = undefined
	})
	afterEach(cleanup)

	it("has the Theme of the island (AC1.4)", () => {
		site.siteTheme = { theme: "Dusk" }

		render(<ShopTheme>the page</ShopTheme>)

		expect(screen.getByRole("main").dataset.theme).toBe("Dusk")
	})

	it("hides the page until the Theme is known, and does not show Day first (D15)", () => {
		render(<ShopTheme>the page</ShopTheme>)

		// Testing Library ignores what nobody can see.
		expect(screen.queryByRole("main")).toBeNull()
		expect(screen.queryByText("the page")).not.toBeNull()
	})
})
