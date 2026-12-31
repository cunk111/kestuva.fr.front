import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createBackClient } from "@/lib/back-client"
import { readCatalogue } from "./read-catalogue"

const fetch = vi.fn<(request: Request) => Promise<Response>>()
const read = () => readCatalogue(createBackClient("http://back.example:4000"))

describe("readCatalogue", () => {
	beforeEach(() => {
		vi.stubGlobal("fetch", fetch)
		vi.spyOn(console, "error").mockImplementation(() => {})
	})
	afterEach(() => {
		fetch.mockReset()
		vi.unstubAllGlobals()
		vi.restoreAllMocks()
	})

	it("asks the back for the Products in the language of the site", async () => {
		const products = [{ id: "spare-hook" }, { id: "eye-patch" }]
		fetch.mockResolvedValue(Response.json({ products }))

		expect(await read()).toEqual(products)
		expect(fetch.mock.calls[0]?.[0].url).toBe(
			"http://back.example:4000/products?language=en",
		)
	})

	it.each([
		[
			"refuses",
			async () => Response.json({ error: "unexpected" }, { status: 500 }),
		],
		["is not there", async () => Promise.reject(new TypeError("fetch failed"))],
		["answers something else", async () => new Response("<html>")],
	])(
		"gives null when the back %s, and says why in the logs (AC2.4)",
		async (_case, answer) => {
			fetch.mockImplementation(answer)

			expect(await read()).toBeNull()
			expect(console.error).toHaveBeenCalledOnce()
		},
	)
})
