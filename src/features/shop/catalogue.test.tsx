// @vitest-environment jsdom
import { cleanup, screen, within } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { render } from "@/i18n/testing/render"
import { Catalogue } from "./catalogue"
import type { ProductSummary } from "./product-summary"

const HOOK: ProductSummary = {
	id: "spare-hook",
	name: "Spare hook",
	pictureDescription: "A steel hook on a leather cuff",
	price: { euroCents: 2400, doubloons: 2.4 },
	availability: { kind: "in-stock" },
}
const MAP: ProductSummary = {
	id: "treasure-map",
	name: "Treasure map",
	pictureDescription: "A map with a red cross",
	price: { euroCents: 1005, doubloons: 1.01 },
	availability: { kind: "low-stock", left: 3 },
}
const RUM: ProductSummary = {
	id: "bottle-of-rum",
	name: "Bottle of rum",
	pictureDescription: "A round bottle",
	price: { euroCents: 1000, doubloons: 1 },
	availability: { kind: "sold-out" },
}

// What each Product says, in the order of the page.
const shelves = () =>
	screen.getAllByRole("listitem").map((product) => ({
		name: within(product).getByRole("heading", { level: 2 }).textContent,
		says: [...product.querySelectorAll("p")].map((line) => line.textContent),
	}))

describe("Catalogue", () => {
	afterEach(cleanup)

	it("shows each Product with both prices, and what is left (AC2.1, AC4.1, AC4.2)", () => {
		render(<Catalogue products={[HOOK, MAP, RUM]} />)

		expect(shelves()).toEqual([
			{ name: "Spare hook", says: ["€24 2.4 Doubloons"] },
			{
				name: "Treasure map",
				says: ["€10.05 1.01 Doubloons", "Only 3 left"],
			},
			{ name: "Bottle of rum", says: ["€10 1 Doubloon", "Sold out"] },
		])
	})

	it("leads to the page of each Product (AC2.3)", () => {
		render(<Catalogue products={[HOOK, MAP]} />)

		expect(
			screen
				.queryAllByRole("link")
				.map((link) => [link.textContent, link.getAttribute("href")]),
		).toEqual([
			["Spare hook", "/shop/spare-hook"],
			["Treasure map", "/shop/treasure-map"],
		])
	})

	it("shows the picture of each Product, or a crate (AC2.1, D20)", () => {
		render(
			<Catalogue
				products={[HOOK, { ...MAP, id: "something-new", name: "New" }]}
			/>,
		)

		expect(
			screen.queryByRole("img", { name: HOOK.pictureDescription }),
		).not.toBeNull()
		expect(
			screen.queryByRole("img", { name: "A closed wooden crate" }),
		).not.toBeNull()
	})

	it("keeps in the ring one piece of wood for each Product left, and flies a flag when there is none (D23)", () => {
		render(<Catalogue products={[HOOK, MAP, RUM]} />)

		const rings = screen.getAllByRole("listitem").map((product) => ({
			pieces: product.querySelectorAll('[data-slot="wood"]').length,
			hasFlag: product.querySelector('[data-slot="flag"]') !== null,
		}))
		expect(rings).toEqual([
			{ pieces: 1, hasFlag: false },
			{ pieces: 3, hasFlag: false },
			{ pieces: 0, hasFlag: true },
		])
	})

	it("says so when there is no Product at all", () => {
		render(<Catalogue products={[]} />)

		expect(screen.queryByRole("list")).toBeNull()
		expect(screen.queryByText(/The shelves are empty/)).not.toBeNull()
	})
})
