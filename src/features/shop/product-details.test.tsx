// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { render } from "@/i18n/testing/render"
import type { Product } from "./product"
import { ProductDetails } from "./product-details"

const HOOK: Product = {
	id: "spare-hook",
	name: "Spare hook",
	description: "For the hand that is already a hook.",
	pictureDescription: "A steel hook on a leather cuff",
	price: { euroCents: 2400, doubloons: 2.4 },
	availability: { kind: "in-stock" },
}

const lines = (container: HTMLElement) =>
	[...container.querySelectorAll("p")].map((line) => line.textContent)

describe("ProductDetails", () => {
	afterEach(cleanup)

	it.each([
		["In stock", { kind: "in-stock" }],
		["Only 3 left", { kind: "low-stock", left: 3 }],
		["Sold out", { kind: "sold-out" }],
	] satisfies [string, Product["availability"]][])(
		"shows the texts, both prices and %j (AC3.1, AC4.1, AC4.2)",
		(words, availability) => {
			const { container } = render(
				<ProductDetails product={{ ...HOOK, availability }} />,
			)

			expect(
				screen.queryByRole("heading", { level: 1, name: "Spare hook" }),
			).not.toBeNull()
			expect(lines(container)).toEqual([
				"For the hand that is already a hook.",
				"€24 2.4 Doubloons",
				words,
			])
		},
	)

	it("shows a crate for a Product that has no picture yet (D20)", () => {
		render(<ProductDetails product={HOOK} />)

		expect(
			screen.queryByRole("img", { name: "A closed wooden crate" }),
		).not.toBeNull()
	})

	it("shows the stock in the ring too (D23)", () => {
		const { container } = render(
			<ProductDetails
				product={{ ...HOOK, availability: { kind: "low-stock", left: 2 } }}
			/>,
		)

		expect(container.querySelectorAll('[data-slot="wood"]')).toHaveLength(2)
	})
})
