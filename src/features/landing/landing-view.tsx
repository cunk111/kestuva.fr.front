"use client"

import dynamic from "next/dynamic"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { useSession } from "@/features/session/session-provider"
import {
	PortholeSignIn,
	type SignInPhase,
} from "@/features/sign-in/porthole-sign-in"
import { resolveSky, type Sky } from "@/features/theme/resolve-sky"
import { resolveTheme } from "@/features/theme/resolve-theme"
import type { Theme } from "@/features/theme/theme"
import { type Cloud, placeCloud } from "./cloud-place"
import { FallbackPicture, PortholePicture } from "./fallback-picture"
import { LoadingSpinner } from "./loading-spinner"
import { PauseToggle } from "./pause-toggle"
import { QUOTE_WRITING } from "./quote/quote-font"
import { type QuoteSettings, quoteSettings } from "./quote/quote-settings"
import { QuoteText } from "./quote/quote-text"
import { SceneBoundary } from "./scene-boundary"
import { describeScene } from "./scene-description"
import { canShowGraphicScene } from "./scene-support"
import { SiteMenu } from "./site-menu"
import { skyDirection, startingAngle as startingAngleOf } from "./starting-view"
import { ThemeToggle } from "./theme-toggle"
import { useArrowKeys } from "./use-arrow-keys"
import { useTallScreen } from "./use-tall-screen"
import { ViewHint } from "./view-hint"

// Loaded on its own, in the browser only: three.js is heavy and needs WebGL. The spinner covers
// the download (AC4.1).
const GraphicScene = dynamic(
	() =>
		import("./graphic-scene/graphic-scene").then(
			(module) => module.GraphicScene,
		),
	{ ssr: false },
)

// Only in development. A build drops the import, which would bring the typefaces of the trial to the site
// (plan 005, D5).
const QuotePanel = dynamic(
	async () => {
		if (process.env.NODE_ENV === "development") {
			const { QuotePanel } = await import("./quote/quote-panel")
			return QuotePanel
		}
		return () => null
	},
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
	const t = useTranslations("Landing")
	const sceneTexts = useTranslations("Scene")
	const isSigningIn = usePathname() === "/sign-in"
	// Whether the island was shown before the sign-in: going back then leads to it (plan 007, D5).
	const [hasShownIsland, setHasShownIsland] = useState(!isSigningIn)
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
	// How many steps to the right the arrow keys have asked for, less those to the left.
	const [steps, setSteps] = useState(0)
	// The same up, less down.
	const [tilts, setTilts] = useState(0)
	// Whether the Visitor has moved the view themselves: they need no hint any more.
	const [hasMoved, setHasMoved] = useState(false)
	// A picture cannot travel: without the scene, or before it, the Porthole is there at once (AC5.1).
	const canTravel = isReady && !showsPicture
	const { user } = useSession()
	const wayBack = user ? "entering" : "closing"
	// Follows the address. At the address of the sign-in from the start, there is no trip (AC2.6).
	const [signIn, setSignIn] = useState<{
		isAsked: boolean
		phase: SignInPhase | undefined
	}>({ isAsked: isSigningIn, phase: isSigningIn ? "open" : undefined })
	if (signIn.isAsked !== isSigningIn) {
		const [travelling, arrived] = isSigningIn
			? (["opening", "open"] as const)
			: ([wayBack, undefined] as const)
		setSignIn({
			isAsked: isSigningIn,
			phase: canTravel ? travelling : arrived,
		})
	}
	const isTravelling =
		canTravel && signIn.phase !== undefined && signIn.phase !== "open"
	// The scene can also stop working on the way.
	const phase =
		canTravel || signIn.phase === undefined
			? signIn.phase
			: isSigningIn
				? "open"
				: undefined
	const [hasBeenAtSignIn, setHasBeenAtSignIn] = useState(false)
	const signInScreen = useRef<HTMLDivElement>(null)
	const isTallScreen = useTallScreen()
	// What the panel of settings has changed. Only in development, and forgotten on reload.
	// Each kind of screen keeps its own changes when a phone is turned.
	const [changes, setChanges] = useState<
		Readonly<Record<"wide" | "tall", Partial<QuoteSettings>>>
	>({ wide: {}, tall: {} })
	const shape = isTallScreen ? "tall" : "wide"
	const settings = { ...quoteSettings(isTallScreen), ...changes[shape] }
	const [writing, setWriting] = useState(QUOTE_WRITING)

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

	useEffect(() => {
		if (isSigningIn) {
			setHasBeenAtSignIn(true)
		} else {
			setHasShownIsland(true)
		}
	}, [isSigningIn])

	// Not a React state: it changes with every picture (plan 007, D7).
	function followTrip(framing: number) {
		signInScreen.current?.style.setProperty("--journey", String(framing))
		if (framing === (isSigningIn ? 1 : 0)) {
			setSignIn({
				isAsked: isSigningIn,
				phase: isSigningIn ? "open" : undefined,
			})
		}
	}

	function chooseTheme(chosen: Theme) {
		setTheme(chosen)
		if (opening !== undefined) {
			setSky(resolveSky(opening.now, opening.timeZone, chosen, true))
		}
	}

	useArrowKeys({
		isActive: isReady && !showsPicture && !isSigningIn,
		onTurn: (more) => {
			setSteps((current) => current + more)
			setHasMoved(true)
		},
		onTilt: (more) => {
			setTilts((current) => current + more)
			setHasMoved(true)
		},
	})

	return (
		<div
			// The colours of the controls follow it (globals.css).
			data-theme={theme}
			// At the sign-in, the veil over its own colour is opaque until the scene is behind it.
			className={`relative h-dvh overflow-hidden ${isSigningIn ? "bg-glass-solid" : "bg-sky-50"}`}
		>
			{theme !== undefined && !isSigningIn && (
				// First in the page, so first in the keyboard order (AC5.2); above the spinner and the
				// scene, so visible while the scene loads.
				<div className="absolute bottom-6 left-1/2 z-10 flex w-max -translate-x-1/2 items-center gap-2 lg:right-4 lg:left-auto lg:translate-x-0">
					<ThemeToggle theme={theme} onThemeChange={chooseTheme} />
					{!showsPicture && (
						<PauseToggle isPaused={isPaused} onPausedChange={setIsPaused} />
					)}
				</div>
			)}
			{theme !== undefined && !isSigningIn && (
				<SiteMenu takesFocus={hasBeenAtSignIn} />
			)}
			{showsPicture && theme !== undefined ? (
				!isSigningIn && <FallbackPicture theme={theme} />
			) : (
				<>
					<div
						// The frame of the focus is over the scene, dark and white to be seen on any Theme.
						className="absolute inset-0 outline-none focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-1 focus-visible:after:border-4 focus-visible:after:border-white focus-visible:after:outline-4 focus-visible:after:outline-slate-900 focus-visible:after:outline-solid"
						// An application, so that screen readers leave the arrow keys to the view (plan 006, D6).
						// At the sign-in, the view cannot be moved: only its description remains.
						{...(isReady && !isSigningIn
							? {
									role: "application",
									"aria-label": t("view"),
									tabIndex: 0,
								}
							: {})}
					>
						<div
							className="absolute inset-0"
							// Before the first picture is drawn, there is nothing to describe yet.
							{...(isReady && theme !== undefined
								? {
										role: "img",
										"aria-label": describeScene(sceneTexts, theme, sky),
									}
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
											isAtPorthole={isSigningIn}
											isTravelling={isTravelling}
											isEntering={phase === "entering"}
											showsQuote={!settings.isHtml && !isSigningIn}
											quoteSettings={settings}
											quoteWriting={writing}
											onReady={() => setIsReady(true)}
											onMove={() => setHasMoved(true)}
											onTravel={followTrip}
										/>
									</SceneBoundary>
								)}
							{/* Inside the described picture: a screen reader gets its description, not the text. */}
							{settings.isHtml && theme !== undefined && !isSigningIn && (
								<QuoteText
									theme={theme}
									isTallScreen={isTallScreen}
									settings={settings}
									writing={writing}
								/>
							)}
						</div>
					</div>
					{isReady && theme !== undefined && !hasMoved && !isSigningIn && (
						// Over the scene, under the toggles.
						<ViewHint theme={theme} isPaused={isPaused} />
					)}
					{process.env.NODE_ENV === "development" &&
						isReady &&
						!isSigningIn && (
							<QuotePanel
								settings={settings}
								isTallScreen={isTallScreen}
								onChange={(change) =>
									setChanges((current) => ({
										...current,
										[shape]: { ...current[shape], ...change },
									}))
								}
								onWriting={setWriting}
							/>
						)}
					{!isReady && !(isSigningIn && theme !== undefined) && (
						// Under reduced motion there is no scene to wait for, so no spinner either, even for the
						// moment before the page runs in the browser. At the sign-in, the Visitor can start at once.
						<div className="absolute inset-0 grid place-items-center bg-sky-50 motion-reduce:hidden">
							<LoadingSpinner />
						</div>
					)}
				</>
			)}
			{phase !== undefined && theme !== undefined && (
				<PortholeSignIn
					phase={phase}
					screen={signInScreen}
					comesFromIsland={hasShownIsland}
					// Also while the scene loads (AC5.1).
					picture={
						(showsPicture || !isReady) && <PortholePicture theme={theme} />
					}
				/>
			)}
		</div>
	)
}
