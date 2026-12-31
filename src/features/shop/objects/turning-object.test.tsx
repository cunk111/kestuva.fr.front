// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TurningObject } from "./turning-object"

// jsdom has no WebGL: a stand-in keeps what runs before each picture, and the test draws the pictures.
const scene = vi.hoisted(() => ({
	draw: (_state: unknown, _elapsed: number) => {},
	frameloop: "",
}))
vi.mock("@react-three/fiber", () => ({
	Canvas: ({
		frameloop,
		children,
	}: {
		frameloop: string
		children: ReactNode
	}) => {
		scene.frameloop = frameloop
		return children
	},
	useFrame: (draw: typeof scene.draw) => {
		scene.draw = draw
	},
}))

// In the page, <mesh> is then an unknown element: it gets the only thing that the object changes.
function open(isPaused: boolean, onReady = () => {}) {
	const { container } = render(
		<TurningObject id="spare-hook" isPaused={isPaused} onReady={onReady} />,
	)
	const rotation = { y: 0 }
	Object.assign(container.querySelector("mesh") ?? {}, { rotation })
	return rotation
}

describe("TurningObject", () => {
	beforeEach(() => {
		// React does not know the elements of three.js.
		vi.spyOn(console, "error").mockImplementation(() => {})
		vi.stubGlobal("requestAnimationFrame", (run: () => void) => run())
	})
	afterEach(() => {
		cleanup()
		vi.unstubAllGlobals()
		vi.restoreAllMocks()
	})

	it("says once that it is drawn, on the side that the still picture shows (AC3.6)", () => {
		const onReady = vi.fn()
		const rotation = open(false, onReady)
		expect(onReady).not.toHaveBeenCalled()

		scene.draw(null, 0.1)
		expect(onReady).toHaveBeenCalledOnce()
		expect(rotation.y).toBe(0)

		scene.draw(null, 0.1)
		expect(onReady).toHaveBeenCalledOnce()
	})

	it("turns with each picture (AC3.4)", () => {
		const rotation = open(false)
		scene.draw(null, 0.1)
		scene.draw(null, 0.1)

		expect(rotation.y).toBeGreaterThan(0)
		expect(scene.frameloop).toBe("always")
	})

	it("stands still while it is paused, and draws nothing for that (AC3.4)", () => {
		const rotation = open(true)
		scene.draw(null, 0.1)
		scene.draw(null, 0.1)

		expect(rotation.y).toBe(0)
		expect(scene.frameloop).toBe("demand")
	})
})
