import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useRef } from "react"
import { LONGEST_TAP_MOVE, stepForTap } from "../edge-tap"
import {
	advanceView,
	dragTilt,
	dragView,
	STARTING_VIEW,
	stepView,
	type TiltLimit,
	tiltLimit,
	tiltView,
} from "../view-angle"
import { cameraAim } from "./camera-aim"
import { frameIsland } from "./camera-framing"
import { ISLAND_RADIUS, VOLCANO } from "./island-layout"

// Moves the camera on a sphere around the island: its distance never changes (AC6.3, AC4.1).
export function TurningCamera({
	startingAngle,
	steps,
	tilts,
	isPaused,
	onTiltLimitChange,
}: {
	// Read once, when the scene starts: the view does not move when the Theme changes (AC6.13).
	startingAngle: number
	// Steps to the right asked for with the Rotation controls or the arrow keys since the page opened.
	steps: number
	// Steps up asked for with the Tilt controls or the arrow keys since the page opened.
	tilts: number
	isPaused: boolean
	onTiltLimitChange: (limit: TiltLimit | undefined) => void
}) {
	const camera = useThree((state) => state.camera)
	const canvas = useThree((state) => state.gl.domElement)
	const size = useThree((state) => state.size)
	const invalidate = useThree((state) => state.invalidate)
	// Not a React state: it changes with every picture. Never stored, so a reload starts over (AC6.9).
	const view = useRef({ ...STARTING_VIEW, angle: startingAngle })
	const stepsTaken = useRef(steps)
	const tiltsTaken = useRef(tilts)
	const limit = useRef<TiltLimit | undefined>(undefined)
	const reportLimit = useRef(onTiltLimitChange)
	reportLimit.current = onTiltLimitChange

	function checkLimit() {
		const now = tiltLimit(view.current)
		if (now !== limit.current) {
			limit.current = now
			reportLimit.current(now)
		}
	}

	const { distance, shareOfHeight } = frameIsland({
		islandRadius: ISLAND_RADIUS,
		topHeight: VOLCANO.topHeight,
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

	// biome-ignore lint/correctness/useExhaustiveDependencies: checkLimit only reads refs.
	useEffect(() => {
		if (tilts !== tiltsTaken.current) {
			view.current = tiltView(view.current, tilts - tiltsTaken.current)
			tiltsTaken.current = tilts
			checkLimit()
			invalidate()
		}
	}, [tilts, invalidate])

	// biome-ignore lint/correctness/useExhaustiveDependencies: checkLimit only reads refs.
	useEffect(() => {
		let lastX: number | undefined
		// Only a mouse tilts the view: on a touch screen, a vertical swipe scrolls the page (AC4.5).
		let lastY: number | undefined
		// Where the pointer went down, until it has moved too far for a tap.
		let tapStart: { x: number; y: number } | undefined

		function start(event: PointerEvent) {
			// Only the main mouse button or the first finger.
			if (event.isPrimary && event.button === 0) {
				tapStart = { x: event.clientX, y: event.clientY }
				lastX = event.clientX
				lastY = event.pointerType === "mouse" ? event.clientY : undefined
				// The drag goes on when the pointer passes over a control or leaves the window.
				canvas.setPointerCapture(event.pointerId)
			}
		}
		function move(event: PointerEvent) {
			if (
				tapStart !== undefined &&
				event.isPrimary &&
				Math.hypot(event.clientX - tapStart.x, event.clientY - tapStart.y) >
					LONGEST_TAP_MOVE
			) {
				tapStart = undefined
			}
			if (event.isPrimary && lastX !== undefined) {
				const pixels = event.clientX - lastX
				lastX = event.clientX
				view.current = dragView(view.current, pixels, islandRadiusInPixels)
				if (lastY !== undefined) {
					view.current = dragTilt(
						view.current,
						event.clientY - lastY,
						islandRadiusInPixels,
					)
					lastY = event.clientY
					checkLimit()
				}
				invalidate()
			}
		}
		// Also when the browser takes the gesture over, to scroll or zoom the page (AC6.8).
		function end(event: PointerEvent) {
			if (event.isPrimary) {
				tapStart = undefined
				lastX = undefined
				lastY = undefined
			}
		}
		function release(event: PointerEvent) {
			if (event.isPrimary && tapStart !== undefined) {
				const { left, top, width, height } = canvas.getBoundingClientRect()
				const step = stepForTap(
					{ x: event.clientX - left, y: event.clientY - top },
					{ width, height },
				)
				if (step?.turn) {
					view.current = stepView(view.current, step.turn)
					invalidate()
				} else if (step?.tilt) {
					view.current = tiltView(view.current, step.tilt)
					checkLimit()
					invalidate()
				}
			}
			end(event)
		}

		// A click on the scene takes the focus off any control, so that the arrow keys move the view. The
		// scene does not get it: its frame would appear at the next key.
		function releaseFocus(event: MouseEvent) {
			event.preventDefault()
			if (document.activeElement instanceof HTMLElement) {
				document.activeElement.blur()
			}
		}

		canvas.addEventListener("mousedown", releaseFocus)
		canvas.addEventListener("pointerdown", start)
		canvas.addEventListener("pointermove", move)
		canvas.addEventListener("pointerup", release)
		canvas.addEventListener("pointercancel", end)
		return () => {
			canvas.removeEventListener("mousedown", releaseFocus)
			canvas.removeEventListener("pointerdown", start)
			canvas.removeEventListener("pointermove", move)
			canvas.removeEventListener("pointerup", release)
			canvas.removeEventListener("pointercancel", end)
		}
	}, [canvas, islandRadiusInPixels, invalidate])

	useFrame((_, elapsed) => {
		view.current = advanceView(view.current, elapsed, isPaused)

		const { angle, height: elevation, isGliding } = view.current
		const height = Math.sin(elevation) * distance
		const away = Math.cos(elevation) * distance
		camera.position.set(Math.sin(angle) * away, height, Math.cos(angle) * away)
		camera.lookAt(0, height - Math.tan(cameraAim(elevation)) * away, 0)

		if (isGliding) {
			invalidate()
		}
	})

	return null
}
