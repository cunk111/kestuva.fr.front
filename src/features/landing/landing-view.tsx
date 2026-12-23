"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { FallbackPicture } from "./fallback-picture"
import { LoadingSpinner } from "./loading-spinner"
import { PauseToggle } from "./pause-toggle"
import { RotationControls } from "./rotation-controls"
import { SceneBoundary } from "./scene-boundary"
import { SCENE_DESCRIPTIONS } from "./scene-description"
import { canShowGraphicScene } from "./scene-support"
import { startingAngle as startingAngleOf } from "./starting-view"
import { resolveSky, type Sky } from "./theme/resolve-sky"
import { resolveTheme } from "./theme/resolve-theme"
import type { Theme } from "./theme/theme"
import { ThemeToggle } from "./theme-toggle"

// Loaded on its own, in the browser only: three.js is heavy and needs WebGL. The spinner covers
// the download (AC4.1).
const GraphicScene = dynamic(
	() =>
		import("./graphic-scene/graphic-scene").then(
			(module) => module.GraphicScene,
		),
	{ ssr: false },
)

export function LandingView() {
	// Unknown until the page runs in the browser: the server does not know the Visitor's time zone.
	const [theme, setTheme] = useState<Theme>()
	// When the page opened, and where: the sky never follows the time afterwards (AC1.5).
	const [opening, setOpening] = useState<{ now: Date; timeZone: string }>()
	const [sky, setSky] = useState<Sky>()
	// Decided with the Theme the page opens with, and kept when it changes (plan 002, D8).
	const [startingAngle, setStartingAngle] = useState(0)
	// Decided at the same time as the Theme, then only if the scene fails to start.
	const [showsPicture, setShowsPicture] = useState(false)
	const [isReady, setIsReady] = useState(false)
	// Never stored: the scene moves again after a reload (AC5.10).
	const [isPaused, setIsPaused] = useState(false)
	// How many steps to the right the Rotation controls have asked for, less those to the left.
	const [steps, setSteps] = useState(0)

	// Once, on opening: the Theme does not follow the sun afterwards (AC2.5).
	useEffect(() => {
		const { timeZone } = new Intl.DateTimeFormat().resolvedOptions()
		const now = new Date()
		const openingTheme = resolveTheme(now, timeZone)
		const openingSky = resolveSky(now, timeZone, openingTheme, false)
		setOpening({ now, timeZone })
		setTheme(openingTheme)
		setSky(openingSky)
		setStartingAngle(startingAngleOf(openingTheme, openingSky))
		setShowsPicture(!canShowGraphicScene())
	}, [])

	function chooseTheme(chosen: Theme) {
		setTheme(chosen)
		if (opening !== undefined) {
			setSky(resolveSky(opening.now, opening.timeZone, chosen, true))
		}
	}

	return (
		<div className="relative h-dvh overflow-hidden bg-sky-50">
			{theme !== undefined && (
				// First in the page, so first in the keyboard order (AC5.2); above the spinner and the
				// scene, so visible while the scene loads.
				<div className="absolute top-3 right-3 z-10 flex items-center gap-2">
					<ThemeToggle theme={theme} onThemeChange={chooseTheme} />
					{!showsPicture && (
						<PauseToggle isPaused={isPaused} onPausedChange={setIsPaused} />
					)}
				</div>
			)}
			{showsPicture && theme !== undefined ? (
				<FallbackPicture theme={theme} />
			) : (
				<>
					{isReady && (
						// After the toggles in the keyboard order, before the scene.
						<div className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2">
							<RotationControls
								onTurn={(more) => setSteps((current) => current + more)}
							/>
						</div>
					)}
					<div
						className="absolute inset-0"
						// Before the first picture is drawn, there is nothing to describe yet.
						{...(isReady && theme !== undefined
							? { role: "img", "aria-label": SCENE_DESCRIPTIONS[theme] }
							: { "aria-hidden": true })}
					>
						{theme !== undefined && sky !== undefined && (
							<SceneBoundary onFail={() => setShowsPicture(true)}>
								<GraphicScene
									theme={theme}
									sky={sky}
									startingAngle={startingAngle}
									isPaused={isPaused}
									steps={steps}
									onReady={() => setIsReady(true)}
								/>
							</SceneBoundary>
						)}
					</div>
					{!isReady && (
						// Under reduced motion there is no scene to wait for, so no spinner either, even for the
						// moment before the page runs in the browser.
						<div className="absolute inset-0 grid place-items-center bg-sky-50 motion-reduce:hidden">
							<LoadingSpinner />
						</div>
					)}
				</>
			)}
		</div>
	)
}
