import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createBackClient } from "@/lib/back-client"
import { readProduct } from "./read-product"

const fetch = vi.fn<(request: Request) => Promise<Response>>()
const read = (productId: string) =>
	readProduct(createBackClient("http://back.example:4000"), productId)

describe("readProduct", () => {
	beforeEach(() => {
		vi.stubGlobal("fetch", fetch)
		vi.spyOn(console, "error").mockImplementation(() => {})
	})
	afterEach(() => {
		fetch.mockReset()
		vi.unstubAllGlobals()
		vi.restoreAllMocks()
	})

	it("asks the back for the Product in the language of the site", async () => {
		const product = { id: "spare-hook", name: "Spare hook" }
		fetch.mockResolvedValue(Response.json({ product }))

		expect(await read("spare-hook")).toEqual({ kind: "found", product })
		expect(fetch.mock.calls[0]?.[0].url).toBe(
			"http://back.example:4000/products/spare-hook?language=en",
		)
	})

	// 400 is for an address that could not be the one of a Product, such as "Spare_Hook".
	it.each([400, 404])(
		"says that the Product is unknown when the back answers %i (AC3.3)",
		async (status) => {
			fetch.mockResolvedValue(Response.json({ error: "any" }, { status }))

			expect(await read("Spare_Hook")).toEqual({ kind: "unknown" })
			expect(console.error).not.toHaveBeenCalled()
		},
	)

	it.each([
		[
			"fails",
			async () => Response.json({ error: "unexpected" }, { status: 500 }),
		],
		["is not there", async () => Promise.reject(new TypeError("fetch failed"))],
		["answers something else", async () => new Response("<html>")],
	])(
		"says that there is no answer when the back %s, and why in the logs (AC2.4)",
		async (_case, answer) => {
			fetch.mockImplementation(answer)

			expect(await read("spare-hook")).toEqual({ kind: "no-answer" })
			expect(console.error).toHaveBeenCalledOnce()
		},
	)
})
