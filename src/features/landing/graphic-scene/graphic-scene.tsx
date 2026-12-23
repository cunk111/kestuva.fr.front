"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useRef } from "react"
import { PCFShadowMap } from "three"
import type { Theme } from "../theme/theme"
import { frameIsland, VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"
import { Island } from "./island"
import { ISLAND_RADIUS } from "./island-layout"
import { Lighting } from "./lighting"
import { SceneTime } from "./scene-time"
import { Sea } from "./sea"
import { Sky } from "./sky"
import { THEME_SETTINGS } from "./theme-settings"

// How high the camera stands above the sea, as an angle seen from the centre of the island.
const CAMERA_ELEVATION = (19.5 * Math.PI) / 180
// How far down it looks. Less than its elevation, so that it aims above the island and keeps a
// strip of sky at the top of the screen.
const CAMERA_PITCH = (13.8 * Math.PI) / 180

function Camera() {
	const camera = useThree((state) => state.camera)
	const aspect = useThree((state) => state.size.width / state.size.height)
	const invalidate = useThree((state) => state.invalidate)

	useLayoutEffect(() => {
		const { distance } = frameIsland({ islandRadius: ISLAND_RADIUS, aspect })
		const height = Math.sin(CAMERA_ELEVATION) * distance
		const away = Math.cos(CAMERA_ELEVATION) * distance
		camera.position.set(0, height, away)
		camera.lookAt(0, height - Math.tan(CAMERA_PITCH) * away, 0)
		invalidate()
	}, [camera, aspect, invalidate])

	return null
}

// Tells when the first picture has been drawn. A frame callback runs just before its picture, so
// the scene is ready at the browser's next frame.
function FirstPicture({ onDrawn }: { onDrawn: () => void }) {
	const isDrawn = useRef(false)
	useFrame(() => {
		if (!isDrawn.current) {
			isDrawn.current = true
			requestAnimationFrame(onDrawn)
		}
	})
	return null
}

export function GraphicScene({
	theme,
	isPaused,
	onReady,
}: {
	theme: Theme
	isPaused: boolean
	onReady: () => void
}) {
	const settings = THEME_SETTINGS[theme]
	return (
		<Canvas
			// While paused, a picture is drawn only when something else changes, such as the Theme.
			frameloop={isPaused ? "demand" : "always"}
			dpr={[1, 2]}
			flat
			shadows={{ type: PCFShadowMap }}
			camera={{ fov: VERTICAL_FIELD_OF_VIEW_DEGREES, near: 0.5, far: 1000 }}
		>
			<Camera />
			<SceneTime isPaused={isPaused}>
				<Sky settings={settings} />
				<Lighting settings={settings} />
				<Sea settings={settings} />
				<Island settings={settings} />
			</SceneTime>
			<FirstPicture onDrawn={onReady} />
		</Canvas>
	)
}
