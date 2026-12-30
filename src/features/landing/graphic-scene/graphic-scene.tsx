"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { useRef } from "react"
import { PCFShadowMap } from "three"
// The sky the scene shows, as opposed to the Sky component that draws it.
import type { Sky as ResolvedSky } from "@/features/theme/resolve-sky"
import type { Theme } from "@/features/theme/theme"
import type { Cloud } from "../cloud-place"
import type { QuoteWriting } from "../quote/quote-font"
import { flightCircle, type QuoteSettings } from "../quote/quote-settings"
import { lightDirection, skyDirection } from "../starting-view"
import { VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"
import { FloatingQuote } from "./floating-quote"
import { Island } from "./island"
import { Lighting } from "./lighting"
import { Parrot } from "./parrot"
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
	isAtPorthole,
	isTravelling,
	isEntering,
	showsQuote,
	quoteSettings,
	quoteWriting,
	onReady,
	onMove,
	onTravel,
}: {
	theme: Theme
	sky: ResolvedSky
	cloud: Cloud
	// The angle the view opens at, which turns with the sun (plan 002, D1).
	startingAngle: number
	isPaused: boolean
	steps: number
	tilts: number
	// Whether the island is in the Porthole of the sign-in, where the view stands still.
	isAtPorthole: boolean
	// Whether it goes there and back in a trip, rather than at once.
	isTravelling: boolean
	// Whether the way back is that of a User who has just signed in.
	isEntering: boolean
	// Whether the words of the Quote stand in the scene: on a tall screen, they are text of the page.
	showsQuote: boolean
	quoteSettings: QuoteSettings
	quoteWriting: QuoteWriting
	onReady: () => void
	// Called when the Visitor moves the view with a drag, a tap or a click.
	onMove: () => void
	// Called with every picture of a trip, from 0, the whole island, to 1, the island in the Porthole.
	onTravel: (framing: number) => void
}) {
	const settings = themeSettings(theme, sky)
	const body = skyDirection(theme, sky)
	const light = lightDirection(body)
	return (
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
				isAtPorthole={isAtPorthole}
				isTravelling={isTravelling}
				isEntering={isEntering}
				onMove={onMove}
				onTravel={onTravel}
			/>
			<SceneTime theme={theme} isPaused={isPaused}>
				<Sky settings={settings} sky={sky} direction={body} cloud={cloud} />
				<Lighting settings={settings} direction={light} />
				<Sea settings={settings} startingAngle={startingAngle} body={body} />
				<Island settings={settings} />
				<Seaplane
					waveHeight={settings.sea.waveHeight}
					dayCircle={flightCircle(quoteSettings)}
				/>
				<Parrot />
				{showsQuote && (
					<FloatingQuote
						theme={theme}
						startingAngle={startingAngle}
						settings={quoteSettings}
						writing={quoteWriting}
					/>
				)}
			</SceneTime>
			<FirstPicture onDrawn={onReady} />
		</Canvas>
	)
}
