import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useRef } from "react"
import { PerspectiveCamera } from "three"
import { portholeLayout } from "@/features/sign-in/porthole-layout"
import { LONGEST_TAP_MOVE, stepForTap } from "../edge-tap"
import {
	goToPorthole,
	type Journey,
	leavePorthole,
	momentOf,
} from "../porthole-journey"
import {
	advanceView,
	dragTilt,
	dragView,
	STARTING_HEIGHT,
	STARTING_VIEW,
	stepView,
	tiltView,
} from "../view-angle"
import { cameraAim } from "./camera-aim"
import { frameIsland } from "./camera-framing"
import { ISLAND_RADIUS, VOLCANO } from "./island-layout"
import { frameInPorthole } from "./porthole-framing"

// Moves the camera on a sphere around the island: its distance never changes (AC6.3, AC4.1).
export function TurningCamera({
	startingAngle,
	steps,
	tilts,
	isPaused,
	isAtPorthole,
	onPortholeMove,
}: {
	// Read once, when the scene starts: the view does not move when the Theme changes (AC6.13).
	startingAngle: number
	// Steps to the right asked for with the arrow keys since the page opened.
	steps: number
	// Steps up asked for with the arrow keys since the page opened.
	tilts: number
	isPaused: boolean
	// Whether the view goes to the porthole of the sign-in and stays there.
	isAtPorthole: boolean
	// Called with every picture of the way there and back, from 0 (away) to 1 (there).
	onPortholeMove: (framing: number) => void
}) {
	const camera = useThree((state) => state.camera)
	const canvas = useThree((state) => state.gl.domElement)
	const size = useThree((state) => state.size)
	const invalidate = useThree((state) => state.invalidate)
	// Not a React state: it changes with every picture. Never stored, so a reload starts over (AC6.9).
	const view = useRef({ ...STARTING_VIEW, angle: startingAngle })
	const stepsTaken = useRef(steps)
	const tiltsTaken = useRef(tilts)
	const journey = useRef<Journey | undefined>(undefined)
	const framing = useRef(0)
	const wasAtPorthole = useRef(false)
	const reportMove = useRef(onPortholeMove)
	reportMove.current = onPortholeMove

	useEffect(() => {
		if (isAtPorthole === wasAtPorthole.current) {
			return
		}
		wasAtPorthole.current = isAtPorthole
		// What remains of a step would move the view away from the porthole.
		view.current = {
			...view.current,
			stepLeft: 0,
			heightLeft: 0,
			isGliding: false,
		}
		journey.current = isAtPorthole
			? goToPorthole(view.current, framing.current, STARTING_HEIGHT)
			: leavePorthole(view.current, framing.current)
		invalidate()
	}, [isAtPorthole, invalidate])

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

	useEffect(() => {
		if (tilts !== tiltsTaken.current) {
			view.current = tiltView(view.current, tilts - tiltsTaken.current)
			tiltsTaken.current = tilts
			invalidate()
		}
	}, [tilts, invalidate])

	useEffect(() => {
		let lastX: number | undefined
		// Only a mouse tilts the view: on a touch screen, a vertical swipe scrolls the page (AC4.5).
		let lastY: number | undefined
		// Where the pointer went down, until it has moved too far for a tap.
		let tapStart: { x: number; y: number } | undefined

		function start(event: PointerEvent) {
			// Only the main mouse button or the first finger.
			if (event.isPrimary && event.button === 0 && !wasAtPorthole.current) {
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
			if (wasAtPorthole.current) {
				lastX = undefined
				lastY = undefined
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
			if (event.isPrimary && tapStart !== undefined && !wasAtPorthole.current) {
				const { left, top, width, height } = canvas.getBoundingClientRect()
				const step = stepForTap(
					{ x: event.clientX - left, y: event.clientY - top },
					{ width, height },
				)
				if (step?.turn) {
					view.current = stepView(view.current, step.turn)
				} else if (step?.tilt) {
					view.current = tiltView(view.current, step.tilt)
				}
				invalidate()
			}
			end(event)
		}

		// A click on the scene takes the focus off any control, so that the arrow keys turn the view. The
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
		if (journey.current !== undefined) {
			// No picture is drawn before the journey while paused, so its first step is a short one.
			const isFirst = journey.current.elapsed === 0
			journey.current.elapsed += isFirst ? Math.min(elapsed, 1 / 60) : elapsed
			const moment = momentOf(journey.current)
			view.current = {
				...view.current,
				angle: moment.angle,
				height: moment.height,
			}
			framing.current = moment.framing
			if (moment.isOver) {
				journey.current = undefined
			}
			reportMove.current(moment.framing)
			invalidate()
		} else if (!wasAtPorthole.current) {
			view.current = advanceView(view.current, elapsed, isPaused)
		}

		const { angle, height: elevation, isGliding } = view.current
		const height = Math.sin(elevation) * distance
		const away = Math.cos(elevation) * distance
		camera.position.set(Math.sin(angle) * away, height, Math.cos(angle) * away)
		camera.lookAt(0, height - Math.tan(cameraAim(elevation)) * away, 0)

		if (camera instanceof PerspectiveCamera) {
			const { width, height: screenHeight } = size
			const { zoom, x, y } = frameInPorthole(
				portholeLayout(width, screenHeight),
				{ width, height: screenHeight, distance },
				framing.current,
			)
			camera.zoom = zoom
			// The island moves right and down on the screen when the window on the scene moves left and up.
			camera.setViewOffset(width, screenHeight, -x, -y, width, screenHeight)
		}

		if (isGliding) {
			invalidate()
		}
	})

	return null
}
