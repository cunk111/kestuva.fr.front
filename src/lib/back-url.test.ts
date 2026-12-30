import { describe, expect, it } from "vitest"
import { readBackUrl } from "./back-url"

describe("Address of the back", () => {
	it("is read from BACK_URL", () => {
		expect(readBackUrl({ BACK_URL: "http://127.0.0.1:4000" })).toBe(
			"http://127.0.0.1:4000",
		)
	})

	it.each([
		undefined,
		"",
		"127.0.0.1:4000",
		"localhost:4000",
		"file:///etc/hosts",
	])(
		"is refused, with the name of the variable, when it is %j (SEC2)",
		(address) => {
			expect(() => readBackUrl({ BACK_URL: address })).toThrow(/BACK_URL/)
		},
	)
})
