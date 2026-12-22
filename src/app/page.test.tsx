import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import LandingPage, { metadata } from "./page"

describe("Landing page", () => {
	it("has the title Kestuv'Island (AC1.5)", () => {
		expect(metadata.title).toBe("Kestuv'Island")
	})

	it("shows the loading spinner while the Graphic Scene is not ready (AC4.1)", () => {
		const markup = renderToStaticMarkup(<LandingPage />)

		expect(markup).toMatch(/^<main[^>]*>.*<\/main>$/)
		expect(markup).toContain('role="status"')
	})
})
