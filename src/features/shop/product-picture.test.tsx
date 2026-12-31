// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { render } from "@/i18n/testing/render"
import { ProductPicture } from "./product-picture"

describe("ProductPicture", () => {
	afterEach(cleanup)

	it("shows the still picture of a Product, with its description (AC2.1, AC5.2)", () => {
		render(
			<ProductPicture
				product={{ id: "spare-hook", pictureDescription: "A steel hook" }}
			/>,
		)

		expect(
			screen.queryByRole("img", { name: "A steel hook" })?.getAttribute("src"),
		).toBe("/objects/spare-hook.webp")
	})

	it("shows a crate for a Product that has no picture yet (D20)", () => {
		render(
			<ProductPicture
				product={{ id: "something-new", pictureDescription: "Who knows" }}
			/>,
		)

		expect(screen.getAllByRole("img").map((image) => image.ariaLabel)).toEqual([
			"A closed wooden crate",
		])
	})
})
