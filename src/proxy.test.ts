import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { proxy } from "./proxy"

const SITE = "http://localhost:3000"
const fetch = vi.fn<(request: Request) => Promise<Response>>()

const send = (method: string, path: string, headers: HeadersInit = {}) =>
	proxy(new NextRequest(`${SITE}${path}`, { method, headers }))

describe("Relay to the back", () => {
	beforeEach(() => {
		vi.stubEnv("BACK_URL", "http://back.example:4000")
		vi.stubGlobal("fetch", fetch)
	})
	afterEach(() => {
		fetch.mockReset()
		vi.unstubAllEnvs()
		vi.unstubAllGlobals()
	})

	it.each([
		["GET", "/session"],
		["POST", "/session"],
		["DELETE", "/session"],
		["GET", "/demo-user"],
	])("passes %s /api%s on (plan 009, D5)", async (method, path) => {
		const response = await send(method, `/api${path}`)

		expect(response.headers.get("x-middleware-rewrite")).toBe(
			`http://back.example:4000${path}`,
		)
	})

	it.each([
		["PUT", "/api/session"],
		["POST", "/api/demo-user"],
		["GET", "/api"],
		["GET", "/api/orders"],
		["GET", "/api/products"],
		["GET", "/api/products/spare-hook"],
		["GET", "/api/constructor"],
		["GET", "/api//session"],
		["POST", "/api/auth/sign-up/email"],
	])("answers 404 to %s %s, without the back", async (method, path) => {
		const response = await send(method, path)

		expect(response.status).toBe(404)
		expect(response.headers.has("x-middleware-rewrite")).toBe(false)
	})

	it("sends a signed-in User from the sign-in to the island (AC1.6)", async () => {
		fetch.mockResolvedValue(Response.json({ user: { name: "Robinson" } }))

		const response = await send("GET", "/sign-in", { cookie: "session=1" })

		expect(response.status).toBe(307)
		expect(response.headers.get("location")).toBe(`${SITE}/`)
		const question = fetch.mock.calls[0]?.[0]
		expect(question?.url).toBe("http://back.example:4000/session")
		expect(question?.headers.get("cookie")).toBe("session=1")
	})

	it("shows the sign-in to a Visitor whose session is over", async () => {
		fetch.mockResolvedValue(Response.json({ user: null }))

		const response = await send("GET", "/sign-in", { cookie: "session=1" })

		expect(response.headers.get("x-middleware-next")).toBe("1")
	})

	it("shows the sign-in to a Visitor without a cookie, and does not wait for the back", async () => {
		const response = await send("GET", "/sign-in")

		expect(response.headers.get("x-middleware-next")).toBe("1")
		expect(fetch).not.toHaveBeenCalled()
	})
})
