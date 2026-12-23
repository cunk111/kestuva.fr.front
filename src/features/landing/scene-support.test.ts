// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { canShowGraphicScene } from "./scene-support"

const { getContext: jsdomGetContext } = HTMLCanvasElement.prototype

function openOn(device: { reducesMotion: boolean; hasWebGL: boolean }) {
	const loseContext = vi.fn()
	vi.stubGlobal("matchMedia", (query: string) => ({
		matches:
			query === "(prefers-reduced-motion: reduce)" && device.reducesMotion,
	}))
	const getContext = vi.fn((kind: string) =>
		device.hasWebGL && kind === "webgl2"
			? { getExtension: () => ({ loseContext }) }
			: null,
	)
	Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
		configurable: true,
		value: getContext,
	})
	return { getContext, loseContext }
}

describe("canShowGraphicScene", () => {
	afterEach(() => {
		vi.unstubAllGlobals()
		Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
			configurable: true,
			value: jsdomGetContext,
		})
	})

	it("says yes with WebGL, and gives the trial context back", () => {
		const { loseContext } = openOn({ reducesMotion: false, hasWebGL: true })

		expect(canShowGraphicScene()).toBe(true)
		expect(loseContext).toHaveBeenCalledTimes(1)
	})

	it("says no without WebGL (AC4.3)", () => {
		openOn({ reducesMotion: false, hasWebGL: false })

		expect(canShowGraphicScene()).toBe(false)
	})

	it("says no when the device is asked to reduce motion, whatever it can draw (AC4.4)", () => {
		const { getContext } = openOn({ reducesMotion: true, hasWebGL: true })

		expect(canShowGraphicScene()).toBe(false)
		expect(getContext).not.toHaveBeenCalled()
	})
})
