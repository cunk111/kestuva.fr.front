import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import RootLayout from "./layout"

describe("Root layout", () => {
	it("renders its children in an English document", () => {
		const markup = renderToStaticMarkup(
			<RootLayout params={Promise.resolve({})}>
				<p>child</p>
			</RootLayout>,
		)

		expect(markup).toContain('<html lang="en">')
		expect(markup).toContain("<body><p>child</p></body>")
	})
})
