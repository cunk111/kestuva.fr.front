"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { LoadingSpinner } from "./loading-spinner"
import { PauseToggle } from "./pause-toggle"
import { RotationControls } from "./rotation-controls"
import { SCENE_DESCRIPTIONS } from "./scene-description"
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
	const [isReady, setIsReady] = useState(false)
	// Never stored: the scene moves again after a reload (AC5.10).
	const [isPaused, setIsPaused] = useState(false)
	// How many steps to the right the Rotation controls have asked for, less those to the left.
	const [steps, setSteps] = useState(0)

	// Once, on opening: the Theme does not follow the sun afterwards (AC2.5).
	useEffect(() => {
		const { timeZone } = new Intl.DateTimeFormat().resolvedOptions()
		setTheme(resolveTheme(new Date(), timeZone))
	}, [])

	return (
		<div className="relative h-dvh overflow-hidden bg-sky-50">
			{theme !== undefined && (
				// First in the page, so first in the keyboard order (AC5.2); above the spinner and the
				// scene, so visible while the scene loads.
				<div className="absolute top-3 right-3 z-10 flex items-center gap-2">
					<ThemeToggle theme={theme} onThemeChange={setTheme} />
					<PauseToggle isPaused={isPaused} onPausedChange={setIsPaused} />
				</div>
			)}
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
				{theme !== undefined && (
					<GraphicScene
						theme={theme}
						isPaused={isPaused}
						steps={steps}
						onReady={() => setIsReady(true)}
					/>
				)}
			</div>
			{!isReady && (
				<div className="absolute inset-0 grid place-items-center bg-sky-50">
					<LoadingSpinner />
				</div>
			)}
		</div>
	)
}
