"use client"

import {
	type CSSProperties,
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react"
import { type PortholeLayout, portholeLayout } from "./porthole-layout"
import styles from "./porthole-sign-in.module.css"
import { SignInForm } from "./sign-in-form"

// "opening" while the ring fills, "closing" while it empties.
export type SignInPhase = "opening" | "open" | "closing"

// Narrower than this, the large title would not fit in the column of the form.
const NARROWEST_LARGE_TITLE = 370

function styleOf(layout: PortholeLayout) {
	return {
		"--x": `${layout.centreX}px`,
		"--y": `${layout.centreY}px`,
		"--d": `${layout.diameter}px`,
		"--form-left": `${layout.formLeft}px`,
		"--form-top": `${layout.formTop}px`,
		"--form-width": `${layout.formWidth}px`,
	} as CSSProperties
}

type PortholeSignInProps = {
	theme: "Day" | "Dusk" | "Night"
	phase: SignInPhase
	// Receives --journey with every picture of the camera's way.
	overlay: RefObject<HTMLDivElement | null>
	// Shown in the porthole when there is no Graphic Scene behind it.
	picture?: string | undefined
	onLeave: () => void
}

export function PortholeSignIn({
	theme,
	phase,
	overlay,
	picture,
	onLeave,
}: PortholeSignInProps) {
	const title = useRef<HTMLHeadingElement>(null)
	const [layout, setLayout] = useState<PortholeLayout>()

	useLayoutEffect(() => {
		const element = overlay.current
		if (element === null) {
			return
		}
		const measure = () =>
			setLayout(portholeLayout(element.clientWidth, element.clientHeight))
		measure()
		window.addEventListener("resize", measure)
		return () => window.removeEventListener("resize", measure)
	}, [overlay])

	// The title rather than the first field: on a phone, a field would open the keyboard at once.
	useEffect(() => {
		if (phase === "open") {
			title.current?.focus({ preventScroll: true })
		}
	}, [phase])

	return (
		<div
			ref={overlay}
			className={styles.overlay}
			data-theme={theme}
			data-phase={phase}
			data-stacked={layout?.isStacked}
			data-narrow={
				layout !== undefined && layout.formWidth < NARROWEST_LARGE_TITLE
			}
			data-picture={picture !== undefined}
			style={layout && styleOf(layout)}
		>
			<div aria-hidden="true">
				<div className={styles.veil} />
				<div className={styles.porthole}>
					{picture !== undefined && (
						// biome-ignore lint/performance/noImgElement: the Fallback pictures are already sized and compressed.
						<img src={picture} alt="" className={styles.picture} />
					)}
					<div className={styles.rim} />
					<div className={styles.filled} />
					<div className={styles.halo} />
					<div className={styles.tail} />
					<div className={styles.head} />
				</div>
			</div>
			<section
				aria-labelledby="sign-in-title"
				inert={phase !== "open"}
				className={styles.content}
			>
				<h1
					id="sign-in-title"
					ref={title}
					tabIndex={-1}
					className={styles.title}
				>
					Come ashore
				</h1>
				<p className={styles.introduction}>
					Sign in to pick up where you left off.
				</p>
				<SignInForm onLeave={onLeave} />
			</section>
		</div>
	)
}
