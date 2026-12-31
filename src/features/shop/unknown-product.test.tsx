// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { render } from "@/i18n/testing/render"
import { UnknownProduct } from "./unknown-product"

describe("UnknownProduct", () => {
	afterEach(cleanup)

	it("says that the Product does not exist, and leads to the Catalogue (AC3.3)", () => {
		render(<UnknownProduct />)

		expect(screen.queryByRole("heading", { level: 1 })?.textContent).toBe(
			"This Product does not exist",
		)
		expect(
			screen
				.queryByRole("link", { name: "See all the Products" })
				?.getAttribute("href"),
		).toBe("/shop")
	})
})
