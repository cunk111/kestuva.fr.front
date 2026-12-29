import { vi } from "vitest"

// Next.js replaces this function when it builds the site. Outside a build, it only throws.
vi.mock("next/font/local", () => ({
	default: () => ({ className: "", style: { fontFamily: "" } }),
}))
