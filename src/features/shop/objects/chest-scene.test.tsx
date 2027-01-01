// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { Object3D } from "three"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChestScene } from "./chest-scene"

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

// In the page, <mesh> and <group> are then unknown elements: each gets what the scene changes.
function open(onReady = () => {}) {
	const at = (isPaused: boolean) => (
		<ChestScene id="spare-hook" isPaused={isPaused} onReady={onReady} />
	)
	const { container, rerender } = render(at(false))
	const objects = [...container.querySelectorAll("mesh, group")].map(
		(element) => {
			const { position, scale, rotation } = new Object3D()
			return Object.assign(element, {
				position,
				scale,
				rotation,
				visible: true,
			})
		},
	)
	const pictures = (seconds: number) => {
		for (let picture = 0; picture < seconds * 20; picture += 1) {
			scene.draw(null, 1 / 20)
		}
	}
	// The group that faces the lens, then the Product, the mask, and the Sea chest.
	const [, product, , chest] = objects
	const isShown = () => ({
		product: product?.visible,
		chest: chest?.visible,
	})
	return {
		pictures,
		isShown,
		productTurn: () => product?.rotation.y,
		setPaused: (isPaused: boolean) => rerender(at(isPaused)),
	}
}

describe("ChestScene", () => {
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

	it("says once that it is drawn, with the Product still in the Sea chest (AC1.4)", () => {
		const onReady = vi.fn()
		const { isShown } = open(onReady)
		// However late the first picture comes, the story starts with it.
		scene.draw(null, 5)

		expect(onReady).toHaveBeenCalledOnce()
		expect(isShown()).toEqual({ product: false, chest: true })

		scene.draw(null, 1 / 20)
		expect(onReady).toHaveBeenCalledOnce()
	})

	it("ends with the Product alone, which turns (AC1.1, AC1.2)", () => {
		const { pictures, isShown, productTurn } = open()
		pictures(3)
		expect(isShown()).toEqual({ product: true, chest: false })

		const before = productTurn()
		pictures(1)
		expect(productTurn()).toBeGreaterThan(before ?? Number.NaN)
	})

	it("stops everything with the Pause toggle, and goes on from there (AC3.2)", () => {
		const { pictures, isShown, productTurn, setPaused } = open()
		pictures(1.5)
		const before = productTurn()
		expect(isShown()).toEqual({ product: true, chest: true })

		setPaused(true)
		pictures(5)
		expect(scene.frameloop).toBe("demand")
		expect(productTurn()).toBe(before)
		expect(isShown()).toEqual({ product: true, chest: true })

		setPaused(false)
		pictures(2)
		expect(scene.frameloop).toBe("always")
		expect(isShown()).toEqual({ product: true, chest: false })
	})
})
