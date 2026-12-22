"use client"

import dynamic from "next/dynamic"
import { useState } from "react"
import { LoadingSpinner } from "./loading-spinner"

// Loaded on its own, in the browser only: three.js is heavy and needs WebGL. The spinner covers
// the download (AC4.1).
const GraphicScene = dynamic(
	() =>
		import("./graphic-scene/graphic-scene").then(
			(module) => module.GraphicScene,
		),
	{ ssr: false },
)

const DESCRIPTION =
	"A small pirate island by day: a wooden hut with a thatched roof and a black flag, a few palm trees, a hammock hung between two of them, an open treasure chest full of gold, an unlit campfire and hermit crabs on a sandy beach, surrounded by a turquoise sea."

export function LandingView() {
	const [isReady, setIsReady] = useState(false)

	return (
		<div className="relative h-dvh overflow-hidden bg-sky-50">
			<div
				className="absolute inset-0"
				// Before the first picture is drawn, there is nothing to describe yet.
				{...(isReady
					? { role: "img", "aria-label": DESCRIPTION }
					: { "aria-hidden": true })}
			>
				<GraphicScene onReady={() => setIsReady(true)} />
			</div>
			{!isReady && (
				<div className="absolute inset-0 grid place-items-center bg-sky-50">
					<LoadingSpinner />
				</div>
			)}
		</div>
	)
}
