import { afterEach, describe, expect, it, vi } from "vitest"
import { createBackClient } from "@/lib/back-client"
import { askToSignOut } from "./ask-to-sign-out"

const client = () => createBackClient("http://site.example/api")

function answerWith(answer: () => Promise<Response>) {
	const fetch = vi.fn<(request: Request) => Promise<Response>>(answer)
	vi.stubGlobal("fetch", fetch)
	return fetch
}

describe("Answer of the site to a User who signs out", () => {
	afterEach(() => vi.unstubAllGlobals())

	it("is yes when the session is over (AC3.2)", async () => {
		const fetch = answerWith(async () => new Response(null, { status: 204 }))

		expect(await askToSignOut(client())).toBe(true)
		const request = fetch.mock.calls[0]?.[0]
		expect(request?.method).toBe("DELETE")
		expect(request?.url).toBe("http://site.example/api/session")
	})

	it.each([
		{
			what: "the back fails",
			answer: async () => new Response("", { status: 502 }),
		},
		{
			what: "there is no answer",
			answer: async () => Promise.reject(new TypeError("fetch failed")),
		},
	])("is no when $what (D13)", async ({ answer }) => {
		answerWith(answer)

		expect(await askToSignOut(client())).toBe(false)
	})
})
