import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import LandingPage, { metadata } from "./page"

describe("Landing page", () => {
	it("has the title Kestuv'Island (AC1.5)", () => {
		expect(metadata.title).toBe("Kestuv'Island")
	})

	it("renders an empty main landmark", () => {
		expect(renderToStaticMarkup(<LandingPage />)).toBe("<main></main>")
	})
})
