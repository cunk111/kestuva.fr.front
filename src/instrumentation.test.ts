import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { register } from "./instrumentation"

describe("Start of the server", () => {
	const exit = vi
		.spyOn(process, "exit")
		.mockImplementation(() => undefined as never)
	const log = vi.spyOn(console, "error").mockImplementation(() => {})
	beforeEach(() => {
		vi.stubEnv("NEXT_RUNTIME", "nodejs")
	})
	afterEach(() => {
		vi.unstubAllEnvs()
		vi.clearAllMocks()
	})

	it("stops, and says why, without the address of the back (SEC2)", async () => {
		vi.stubEnv("BACK_URL", undefined)

		await register()

		expect(exit).toHaveBeenCalledWith(1)
		expect(String(log.mock.calls[0]?.[0])).toContain("BACK_URL")
	})

	it("goes on with it", async () => {
		vi.stubEnv("BACK_URL", "http://127.0.0.1:4000")

		await register()

		expect(exit).not.toHaveBeenCalled()
	})
})
