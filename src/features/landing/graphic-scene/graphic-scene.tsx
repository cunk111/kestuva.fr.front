"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { useRef } from "react"
import { PCFShadowMap } from "three"
import type { Cloud } from "../cloud-place"
import { lightDirection, skyDirection } from "../starting-view"
// The sky the scene shows, as opposed to the Sky component that draws it.
import type { Sky as ResolvedSky } from "../theme/resolve-sky"
import type { Theme } from "../theme/theme"
import type { TiltLimit } from "../view-angle"
import { VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"
import { HtmlQuote } from "./html-quote"
import { Island } from "./island"
import { Lighting } from "./lighting"
import { Parrot } from "./parrot"
import { Quote } from "./quote"
import { QuotePanel } from "./quote-panel"
import { SceneTime } from "./scene-time"
import { Sea } from "./sea"
import { Seaplane } from "./seaplane"
import { Sky } from "./sky"
import { themeSettings } from "./theme-settings"
import { TurningCamera } from "./turning-camera"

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
	sky,
	cloud,
	startingAngle,
	isPaused,
	steps,
	tilts,
	onTiltLimitChange,
	onReady,
	isSigningIn,
	onPortholeMove,
}: {
	theme: Theme
	sky: ResolvedSky
	cloud: Cloud
	// The angle the view opens at, which turns with the sun (plan 002, D1).
	startingAngle: number
	isPaused: boolean
	steps: number
	tilts: number
	onTiltLimitChange: (limit: TiltLimit | undefined) => void
	onReady: () => void
	// The view then goes to the porthole of the sign-in, and the quote and its panel give way.
	isSigningIn: boolean
	onPortholeMove: (framing: number) => void
}) {
	const settings = themeSettings(theme, sky)
	const body = skyDirection(theme, sky)
	const light = lightDirection(body)
	return (
		<>
			<Canvas
				// While paused, a picture is drawn only when something else changes, such as the Theme or
				// the view.
				frameloop={isPaused ? "demand" : "always"}
				dpr={[1, 2]}
				flat
				shadows={{ type: PCFShadowMap }}
				// Swiping up or down and pinching stay with the page (AC6.8).
				className="cursor-grab active:cursor-grabbing [&_canvas]:touch-pan-y [&_canvas]:touch-pinch-zoom"
				camera={{ fov: VERTICAL_FIELD_OF_VIEW_DEGREES, near: 0.5, far: 1000 }}
			>
				<TurningCamera
					startingAngle={startingAngle}
					steps={steps}
					tilts={tilts}
					isPaused={isPaused}
					onTiltLimitChange={onTiltLimitChange}
					isAtPorthole={isSigningIn}
					onPortholeMove={onPortholeMove}
				/>
				<SceneTime theme={theme} isPaused={isPaused}>
					<Sky settings={settings} sky={sky} direction={body} cloud={cloud} />
					<Lighting settings={settings} direction={light} />
					<Sea settings={settings} startingAngle={startingAngle} body={body} />
					<Island settings={settings} />
					<Seaplane waveHeight={settings.sea.waveHeight} />
					<Parrot />
					{!isSigningIn && (
						<Quote theme={theme} startingAngle={startingAngle} />
					)}
				</SceneTime>
				<FirstPicture onDrawn={onReady} />
			</Canvas>
			<div
				inert={isSigningIn}
				className={`transition-opacity duration-500 ${isSigningIn ? "opacity-0" : ""}`}
			>
				<HtmlQuote theme={theme} />
				<QuotePanel />
			</div>
		</>
	)
}
