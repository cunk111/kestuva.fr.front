import { afterEach, describe, expect, it, vi } from "vitest"
import { createBackClient } from "@/lib/back-client"
import { askWhoIsThere } from "./who-is-there"

const answerWith = (answer: () => Promise<Response>) => {
	const fetch = vi.fn<(request: Request) => Promise<Response>>(answer)
	vi.stubGlobal("fetch", fetch)
	return fetch
}
const ask = (headers?: { cookie: string }) =>
	askWhoIsThere(createBackClient("http://back.example"), headers)

describe("Who is there", () => {
	afterEach(() => {
		vi.unstubAllGlobals()
	})

	it("is the User that the back names (AC1.5)", async () => {
		const fetch = answerWith(async () =>
			Response.json({ user: { name: "Robinson Crusoe" } }),
		)

		expect(await ask({ cookie: "session=1" })).toEqual({
			name: "Robinson Crusoe",
		})
		const request = fetch.mock.calls[0]?.[0]
		expect(request?.url).toBe("http://back.example/session")
		expect(request?.headers.get("cookie")).toBe("session=1")
	})

	it.each([
		{
			what: "an answer without a User",
			answer: async () => Response.json({ user: null }),
		},
		{
			what: "an error of the back",
			answer: async () =>
				Response.json({ error: "unexpected" }, { status: 500 }),
		},
		{
			what: "an answer that is not JSON",
			answer: async () => new Response("<h1>Bad gateway</h1>"),
		},
		{
			what: "no answer at all",
			answer: async () => {
				throw new TypeError("fetch failed")
			},
		},
	])("is a Visitor after $what (plan 009, D6)", async ({ answer }) => {
		answerWith(answer)

		expect(await ask()).toBeNull()
	})

	it("is a Visitor when the back takes too long", async () => {
		const abort = new AbortController()
		const timeout = vi
			.spyOn(AbortSignal, "timeout")
			.mockReturnValue(abort.signal)
		vi.stubGlobal(
			"fetch",
			({ signal }: Request) =>
				new Promise((_resolve, reject) => {
					signal.addEventListener("abort", () => reject(signal.reason))
				}),
		)

		const answer = ask()
		await vi.waitFor(() => expect(timeout).toHaveBeenCalledWith(3_000))
		abort.abort()

		expect(await answer).toBeNull()
		timeout.mockRestore()
	})
})
