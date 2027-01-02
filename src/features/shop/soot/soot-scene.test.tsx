// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { Object3D } from "three"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SootScene } from "./soot-scene"

// jsdom has no WebGL: a stand-in keeps what runs before each picture, and the test draws the pictures.
const scene = vi.hoisted(() => ({
	draw: () => {},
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

// In the page, <group> is then an unknown element: each gets what the scene changes.
function open() {
	const clock = { current: 0 }
	const porthole = { current: document.createElement("div") }
	const onLeft = vi.fn()
	const at = (isPaused: boolean) => (
		<SootScene
			isPaused={isPaused}
			clock={clock}
			porthole={porthole}
			onLeft={onLeft}
		/>
	)
	const { container, rerender } = render(at(false))
	const balls = [...container.querySelectorAll("group")].map((element) => {
		const { position, scale, rotation } = new Object3D()
		for (const mesh of element.children) {
			Object.assign(mesh, { scale: new Object3D().scale })
		}
		return Object.assign(element, { position, scale, rotation, visible: false })
	})
	return {
		page: container.firstElementChild,
		onLeft,
		shown: () => balls.filter((ball) => ball.visible).length,
		count: balls.length,
		drawAt: (time: number) => {
			clock.current = time
			scene.draw()
		},
		setPaused: (isPaused: boolean) => rerender(at(isPaused)),
	}
}

describe("SootScene", () => {
	beforeEach(() => {
		// React does not know the elements of three.js.
		vi.spyOn(console, "error").mockImplementation(() => {})
		vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
			1280,
		)
		vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(
			720,
		)
		vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
			new DOMRect(80, 100, 500, 500),
		)
	})
	afterEach(() => {
		cleanup()
		vi.restoreAllMocks()
	})

	it("lets the Soot balls out with the clock of the chest, and says when all have left (AC2.2)", () => {
		const { drawAt, shown, count, onLeft } = open()
		drawAt(1)
		expect(shown()).toBe(0)

		drawAt(2.8)
		expect(shown()).toBe(count)
		expect(onLeft).not.toHaveBeenCalled()

		drawAt(20)
		expect(shown()).toBe(0)
		expect(onLeft).toHaveBeenCalled()
	})

	it("is out of the way of a click and of a screen reader (AC3.1, AC3.3)", () => {
		const { page } = open()

		expect(page?.className).toContain("pointer-events-none")
		expect(page?.getAttribute("aria-hidden")).toBe("true")
	})

	it("lets the text show through while it is paused (AC3.2)", () => {
		const { page, setPaused } = open()
		expect(page?.className).not.toContain("opacity-15")
		expect(scene.frameloop).toBe("always")

		setPaused(true)
		expect(page?.className).toContain("opacity-15")
		expect(scene.frameloop).toBe("demand")
	})
})
