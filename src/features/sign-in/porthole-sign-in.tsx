"use client"

import { useRouter } from "next/navigation"
import {
	type CSSProperties,
	type ReactNode,
	type RefObject,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react"
import { useSession } from "@/features/session/session-provider"
import { CloseSignIn } from "./close-sign-in"
import { type PortholeLayout, portholeLayout } from "./porthole-layout"
import styles from "./porthole-sign-in.module.css"
import { SignInForm } from "./sign-in-form"
import { titleFont } from "./title-font"

export type SignInPhase = "opening" | "open" | "closing"

type PortholeSignInProps = {
	phase?: SignInPhase
	screen?: RefObject<HTMLDivElement | null>
	// Whether the page before this one, in the history of the browser, is the island.
	comesFromIsland: boolean
	// Shown in the Porthole when the Graphic Scene is not behind it.
	picture?: ReactNode
}

function styleOf(layout: PortholeLayout): CSSProperties {
	const lengths = {
		"--x": layout.centreX,
		"--y": layout.centreY,
		"--d": layout.diameter,
		"--form-left": layout.formLeft,
		"--form-top": layout.formTop,
		"--form-width": layout.formWidth,
	}
	return Object.fromEntries(
		Object.entries(lengths).map(([name, pixels]) => [name, `${pixels}px`]),
	)
}

// The sign-in, over the whole island, which shows through the Porthole.
export function PortholeSignIn({
	comesFromIsland,
	picture,
}: PortholeSignInProps) {
	const router = useRouter()
	const { user, setUser } = useSession()
	const screen = useRef<HTMLDivElement>(null)
	const [layout, setLayout] = useState<PortholeLayout>()
	const title = useRef<HTMLHeadingElement>(null)
	const isLeaving = useRef(false)

	// Before the browser paints: the form never shows in the wrong place.
	useLayoutEffect(() => {
		function measure() {
			if (screen.current !== null) {
				const { clientWidth, clientHeight } = screen.current
				setLayout(portholeLayout(clientWidth, clientHeight))
			}
		}
		measure()
		window.addEventListener("resize", measure)
		return () => window.removeEventListener("resize", measure)
	}, [])

	// The title rather than the first field: on a phone, a field would open the keyboard at once
	// (plan 007, D9).
	useEffect(() => title.current?.focus(), [])

	const leave = useCallback(() => {
		// The address changes a moment later: a second press would go back once more, out of the site.
		if (isLeaving.current) {
			return
		}
		isLeaving.current = true
		if (comesFromIsland) {
			router.back()
		} else {
			router.replace("/")
		}
	}, [comesFromIsland, router])

	// Nothing to do here for a User (AC1.1), also when Forward or another tab brings them back (AC1.6).
	const isSignedIn = user !== undefined && user !== null
	useEffect(() => {
		if (isSignedIn) {
			leave()
		}
	}, [isSignedIn, leave])

	return (
		<div
			ref={screen}
			className="absolute inset-0 z-20 text-glass-ink"
			data-side-by-side={layout?.isStacked === false ? "" : undefined}
			style={layout && styleOf(layout)}
		>
			<div aria-hidden="true" className={styles.veil} />
			{layout !== undefined && layout.diameter > 0 && (
				<div className={styles.porthole}>{picture}</div>
			)}
			<section
				aria-labelledby="sign-in-title"
				// Only the form scrolls, so its words never pass over the Porthole. The padding leaves room for the
				// ring around the control that has the focus.
				className="absolute top-(--form-top) bottom-0 left-[calc(var(--form-left)-1rem)] w-[calc(var(--form-width)+2rem)] overflow-y-auto px-4"
			>
				<div className="flex min-h-full flex-col pt-2 pb-6 side-by-side:justify-center side-by-side:py-6">
					<h1
						id="sign-in-title"
						ref={title}
						tabIndex={-1}
						className={`${titleFont.className} text-[2.75rem] leading-none tracking-tight outline-none min-[1100px]:text-[3.875rem]`}
					>
						Come ashore
					</h1>
					<p className="mt-3 mb-6 text-lg">
						Sign in to pick up where you left off.
					</p>
					<SignInForm onSignedIn={setUser} onLeave={leave} />
				</div>
			</section>
			<CloseSignIn onClose={leave} />
		</div>
	)
}
