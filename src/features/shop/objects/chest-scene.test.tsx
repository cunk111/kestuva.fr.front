// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { Object3D } from "three"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChestScene, type ChestSceneProps } from "./chest-scene"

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
function open({
	id = "spare-hook",
	onReady = () => {},
}: Partial<ChestSceneProps> = {}) {
	const clock = { current: 0 }
	const at = (isPaused: boolean) => (
		<ChestScene id={id} isPaused={isPaused} clock={clock} onReady={onReady} />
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
		clock,
		objects,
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
		const { isShown } = open({ onReady })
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
		const { clock, pictures, isShown, productTurn, setPaused } = open()
		pictures(1.5)
		const before = productTurn()
		expect(isShown()).toEqual({ product: true, chest: true })

		const stoppedAt = clock.current
		expect(stoppedAt).toBeGreaterThan(1)
		setPaused(true)
		pictures(5)
		expect(scene.frameloop).toBe("demand")
		// What moves with the chest stops too.
		expect(clock.current).toBe(stoppedAt)
		expect(productTurn()).toBe(before)
		expect(isShown()).toEqual({ product: true, chest: true })

		setPaused(false)
		pictures(2)
		expect(scene.frameloop).toBe("always")
		expect(isShown()).toEqual({ product: true, chest: false })
	})

	it("keeps the empty treasure chest, and leaves one dead leaf on the water (AC2.1, AC2.3, AC3.2)", () => {
		const { objects, pictures, setPaused } = open({
			id: "empty-treasure-chest",
		})
		// The group that faces the lens, the chest with its box and its lid, then what brings the leaf nearer.
		const [, chest, , lid, , leaf] = objects
		pictures(2)
		expect(chest?.visible).toBe(true)
		expect(lid?.rotation.x).toBeLessThan(-1.5)
		expect(leaf?.visible).toBe(false)

		pictures(5)
		expect(leaf?.visible).toBe(true)
		const height = leaf?.position.y
		setPaused(true)
		pictures(5)
		expect(leaf?.position.y).toBe(height)

		setPaused(false)
		pictures(6)
		expect(leaf?.position.y).toBeLessThan(-0.85)
		expect(chest?.visible).toBe(true)
	})
})
