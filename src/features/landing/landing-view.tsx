"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { type Cloud, placeCloud } from "./cloud-place"
import { FallbackPicture } from "./fallback-picture"
import { LoadingSpinner } from "./loading-spinner"
import { PauseToggle } from "./pause-toggle"
import { RotationControls } from "./rotation-controls"
import { SceneBoundary } from "./scene-boundary"
import { describeScene } from "./scene-description"
import { canShowGraphicScene } from "./scene-support"
import { skyDirection, startingAngle as startingAngleOf } from "./starting-view"
import { resolveSky, type Sky } from "./theme/resolve-sky"
import { resolveTheme } from "./theme/resolve-theme"
import type { Theme } from "./theme/theme"
import { ThemeToggle } from "./theme-toggle"
import { TiltControls } from "./tilt-controls"
import { useArrowKeys } from "./use-arrow-keys"
import type { TiltLimit } from "./view-angle"

// Loaded on its own, in the browser only: three.js is heavy and needs WebGL. The spinner covers
// the download (AC4.1).
const GraphicScene = dynamic(
	() =>
		import("./graphic-scene/graphic-scene").then(
			(module) => module.GraphicScene,
		),
	{ ssr: false },
)

// Away from the moon and the Dusk sun, whatever the Theme: the Theme toggle can show either
// (plan 003, D10).
function drawCloud(now: Date, timeZone: string) {
	return placeCloud(
		Math.random,
		(["Dusk", "Night"] as const).map((theme) =>
			skyDirection(theme, resolveSky(now, timeZone, theme, false)),
		),
	)
}

export function LandingView() {
	// Unknown until the page runs in the browser: the server does not know the Visitor's time zone.
	const [theme, setTheme] = useState<Theme>()
	// When the page opened, and where: the sky never follows the time afterwards (AC1.5).
	const [opening, setOpening] = useState<{ now: Date; timeZone: string }>()
	const [sky, setSky] = useState<Sky>()
	// Drawn once, when the page opens, and never stored: the next opening has another one.
	const [cloud, setCloud] = useState<Cloud>()
	// Decided with the Theme the page opens with, and kept when it changes (plan 002, D8).
	const [startingAngle, setStartingAngle] = useState(0)
	// Decided at the same time as the Theme, then only if the scene fails to start.
	const [showsPicture, setShowsPicture] = useState(false)
	const [isReady, setIsReady] = useState(false)
	// Never stored: the scene moves again after a reload (AC5.10).
	const [isPaused, setIsPaused] = useState(false)
	// How many steps to the right the Rotation controls and the arrow keys have asked for, less those
	// to the left.
	const [steps, setSteps] = useState(0)
	// The same for the Tilt controls and the arrow keys, up less down, and the limit the view stands at (plan 002, D13).
	const [tilts, setTilts] = useState(0)
	const [tiltLimit, setTiltLimit] = useState<TiltLimit>()

	// Once, on opening: the Theme does not follow the sun afterwards (AC2.5).
	useEffect(() => {
		const { timeZone } = new Intl.DateTimeFormat().resolvedOptions()
		const now = new Date()
		const openingTheme = resolveTheme(now, timeZone)
		const openingSky = resolveSky(now, timeZone, openingTheme, false)
		setOpening({ now, timeZone })
		setTheme(openingTheme)
		setSky(openingSky)
		setCloud(drawCloud(now, timeZone))
		setStartingAngle(startingAngleOf(openingTheme, openingSky))
		setShowsPicture(!canShowGraphicScene())
	}, [])

	function chooseTheme(chosen: Theme) {
		setTheme(chosen)
		if (opening !== undefined) {
			setSky(resolveSky(opening.now, opening.timeZone, chosen, true))
		}
	}

	const turn = (more: number) => setSteps((current) => current + more)
	const tilt = (more: number) => setTilts((current) => current + more)

	useArrowKeys({
		isActive: isReady && !showsPicture,
		onTurn: turn,
		onTilt: tilt,
	})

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
						// After the toggles in the keyboard order, before the scene. The Rotation controls stay
						// at the centre, and the Tilt controls come just after them.
						<div className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2">
							<RotationControls onTurn={turn} />
							<div className="absolute top-0 left-full ml-2">
								<TiltControls onTilt={tilt} limit={tiltLimit} />
							</div>
						</div>
					)}
					<div
						// The frame of the focus is over the scene, dark and white to be seen on any Theme.
						className="absolute inset-0 outline-none focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-1 focus-visible:after:border-4 focus-visible:after:border-white focus-visible:after:outline-4 focus-visible:after:outline-slate-900 focus-visible:after:outline-solid"
						// An application, so that screen readers leave the arrow keys to the view (plan 006, D6).
						{...(isReady
							? {
									role: "application",
									"aria-label":
										"View of the island: turn and tilt it with the arrow keys",
									tabIndex: 0,
								}
							: {})}
					>
						<div
							className="absolute inset-0"
							// Before the first picture is drawn, there is nothing to describe yet.
							{...(isReady && theme !== undefined
								? { role: "img", "aria-label": describeScene(theme, sky) }
								: { "aria-hidden": true })}
						>
							{theme !== undefined &&
								sky !== undefined &&
								cloud !== undefined && (
									<SceneBoundary onFail={() => setShowsPicture(true)}>
										<GraphicScene
											theme={theme}
											sky={sky}
											cloud={cloud}
											startingAngle={startingAngle}
											isPaused={isPaused}
											steps={steps}
											tilts={tilts}
											onTiltLimitChange={setTiltLimit}
											onReady={() => setIsReady(true)}
										/>
									</SceneBoundary>
								)}
						</div>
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
