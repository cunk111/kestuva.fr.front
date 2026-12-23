import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useRef } from "react"
import { advanceView, dragView, STARTING_VIEW, stepView } from "../view-angle"
import { frameIsland } from "./camera-framing"
import { ISLAND_RADIUS } from "./island-layout"

// How high the camera stands above the sea, as an angle seen from the centre of the island.
const CAMERA_ELEVATION = (19.5 * Math.PI) / 180
// How far down it looks. Less than its elevation, so that it aims above the island and keeps a
// strip of sky at the top of the screen.
const CAMERA_PITCH = (13.8 * Math.PI) / 180

// Moves the camera on a circle around the island: its height and distance never change (AC6.3).
export function TurningCamera({
	startingAngle,
	steps,
	isPaused,
}: {
	// Read once, when the scene starts: the view does not move when the Theme changes (AC6.13).
	startingAngle: number
	// Steps to the right asked for with the Rotation controls since the page opened.
	steps: number
	isPaused: boolean
}) {
	const camera = useThree((state) => state.camera)
	const canvas = useThree((state) => state.gl.domElement)
	const size = useThree((state) => state.size)
	const invalidate = useThree((state) => state.invalidate)
	// Not a React state: it changes with every picture. Never stored, so a reload starts over (AC6.9).
	const view = useRef({ ...STARTING_VIEW, angle: startingAngle })
	const stepsTaken = useRef(steps)

	const { distance, shareOfHeight } = frameIsland({
		islandRadius: ISLAND_RADIUS,
		aspect: size.width / size.height,
	})
	const islandRadiusInPixels = (shareOfHeight * size.height) / 2

	// While paused, a picture is drawn only when asked for.
	// biome-ignore lint/correctness/useExhaustiveDependencies: a new distance needs a new picture.
	useLayoutEffect(() => invalidate(), [distance, invalidate])

	useEffect(() => {
		if (steps !== stepsTaken.current) {
			view.current = stepView(view.current, steps - stepsTaken.current)
			stepsTaken.current = steps
			invalidate()
		}
	}, [steps, invalidate])

	useEffect(() => {
		let lastX: number | undefined

		function start(event: PointerEvent) {
			// Only the main mouse button or the first finger.
			if (event.isPrimary && event.button === 0) {
				lastX = event.clientX
				// The drag goes on when the pointer passes over a control or leaves the window.
				canvas.setPointerCapture(event.pointerId)
			}
		}
		function move(event: PointerEvent) {
			if (event.isPrimary && lastX !== undefined) {
				const pixels = event.clientX - lastX
				lastX = event.clientX
				view.current = dragView(view.current, pixels, islandRadiusInPixels)
				invalidate()
			}
		}
		// Also when the browser takes the gesture over, to scroll or zoom the page (AC6.8).
		function end(event: PointerEvent) {
			if (event.isPrimary) {
				lastX = undefined
			}
		}

		canvas.addEventListener("pointerdown", start)
		canvas.addEventListener("pointermove", move)
		canvas.addEventListener("pointerup", end)
		canvas.addEventListener("pointercancel", end)
		return () => {
			canvas.removeEventListener("pointerdown", start)
			canvas.removeEventListener("pointermove", move)
			canvas.removeEventListener("pointerup", end)
			canvas.removeEventListener("pointercancel", end)
		}
	}, [canvas, islandRadiusInPixels, invalidate])

	useFrame((_, elapsed) => {
		view.current = advanceView(view.current, elapsed, isPaused)

		const { angle, stepLeft } = view.current
		const height = Math.sin(CAMERA_ELEVATION) * distance
		const away = Math.cos(CAMERA_ELEVATION) * distance
		camera.position.set(Math.sin(angle) * away, height, Math.cos(angle) * away)
		camera.lookAt(0, height - Math.tan(CAMERA_PITCH) * away, 0)

		if (stepLeft !== 0) {
			invalidate()
		}
	})

	return null
}
