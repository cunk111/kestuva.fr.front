import { afterEach, describe, expect, it, vi } from "vitest"
import { createBackClient } from "@/lib/back-client"
import { askForDemoUser, askToSignIn } from "./ask-to-sign-in"

const CREDENTIALS = { email: "ada@example.com", password: "open sesame" }
const client = () => createBackClient("http://site.example/api")

function answerWith(answer: () => Promise<Response>) {
	const fetch = vi.fn<(request: Request) => Promise<Response>>(answer)
	vi.stubGlobal("fetch", fetch)
	return fetch
}

const refusal = (status: number, error: string, headers = {}) =>
	answerWith(async () => Response.json({ error }, { status, headers }))

describe("Answer of the site to somebody who signs in", () => {
	afterEach(() => vi.unstubAllGlobals())

	it("is the User when the email and the password are right (AC1.1)", async () => {
		const fetch = answerWith(async () =>
			Response.json({ user: { name: "Ada" } }),
		)

		expect(await askToSignIn(client(), CREDENTIALS)).toEqual({
			ok: true,
			value: { name: "Ada" },
		})
		const request = fetch.mock.calls[0]?.[0]
		expect(request?.method).toBe("POST")
		expect(request?.url).toBe("http://site.example/api/session")
		expect(await request?.json()).toEqual(CREDENTIALS)
	})

	it.each([
		[401, "wrong-credentials"],
		// An email or a password longer than the contract accepts.
		[400, "invalid-request"],
	])("is that they are wrong after %i %s (AC1.2)", async (status, error) => {
		refusal(status, error)

		expect(await askToSignIn(client(), CREDENTIALS)).toEqual({
			ok: false,
			error: { reason: "wrong-credentials" },
		})
	})

	it.each([
		["300", 5],
		["241", 5],
		["1", 1],
		["", 1],
	])(
		"is how many minutes to wait after too many attempts, with %j seconds (AC4.1)",
		async (seconds, minutes) => {
			refusal(429, "too-many-attempts", { "retry-after": seconds })

			expect(await askToSignIn(client(), CREDENTIALS)).toEqual({
				ok: false,
				error: { reason: "too-many-attempts", minutes },
			})
		},
	)

	it.each([
		{
			what: "an error of the back",
			answer: async () =>
				Response.json({ error: "unexpected" }, { status: 500 }),
		},
		{
			what: "a relay without its back",
			answer: async () =>
				new Response("Internal Server Error", { status: 500 }),
		},
		{
			what: "no network",
			answer: async () => {
				throw new TypeError("fetch failed")
			},
		},
	])("is that there is none after $what (AC1.4)", async ({ answer }) => {
		answerWith(answer)

		expect(await askToSignIn(client(), CREDENTIALS)).toEqual({
			ok: false,
			error: { reason: "no-answer" },
		})
		expect(await askForDemoUser(client())).toBeNull()
	})

	it("is the email and the password of the Demo User for who asks for them (AC2.2)", async () => {
		const fetch = answerWith(async () => Response.json(CREDENTIALS))

		expect(await askForDemoUser(client())).toEqual(CREDENTIALS)
		expect(fetch.mock.calls[0]?.[0].url).toBe(
			"http://site.example/api/demo-user",
		)
	})
})
