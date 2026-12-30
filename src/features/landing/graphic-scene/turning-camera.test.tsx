// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { PerspectiveCamera } from "three"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TurningCamera } from "./turning-camera"

// jsdom has no WebGL: this stands for the scene, which never draws a picture here.
const scene = vi.hoisted(() => ({ state: {} }))
vi.mock("@react-three/fiber", () => ({
	useFrame: () => {},
	useThree: (select: (state: object) => unknown) => select(scene.state),
}))

describe("TurningCamera", () => {
	afterEach(cleanup)

	it.each([
		{ where: "at the island", isAtPorthole: false, framing: 0 },
		{ where: "at the Porthole", isAtPorthole: true, framing: 1 },
	])(
		"ends at once a trip to where it already is, $where (spec 007, AC4.1)",
		({ isAtPorthole, framing }) => {
			scene.state = {
				camera: new PerspectiveCamera(),
				gl: { domElement: document.createElement("canvas") },
				size: { width: 640, height: 400 },
				invalidate: () => {},
			}
			const onTravel = vi.fn()
			const camera = (isTravelling: boolean) => (
				<TurningCamera
					startingAngle={0}
					steps={0}
					tilts={0}
					isPaused={false}
					isAtPorthole={isAtPorthole}
					isTravelling={isTravelling}
					isEntering={false}
					onMove={() => {}}
					onTravel={onTravel}
				/>
			)
			const { rerender } = render(camera(false))
			expect(onTravel).not.toHaveBeenCalled()

			// The Visitor left, and came back before the scene had heard of it: it never saw the way there.
			rerender(camera(true))

			expect(onTravel).toHaveBeenCalledExactlyOnceWith(framing)
		},
	)
})
