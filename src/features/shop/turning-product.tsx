"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { PauseToggle } from "@/features/low-poly/pause-toggle"
import { SceneBoundary } from "@/features/low-poly/scene-boundary"
import { canShowScene } from "@/features/low-poly/scene-support"
import { findObjectId } from "./objects/object-ids"
import { ProductPicture } from "./product-picture"
import { ProductPorthole } from "./product-porthole"
import type { ProductSummary } from "./product-summary"

// Loaded on its own, in the browser only: three.js is heavy, and the page is complete without it.
const TurningObject = dynamic(
	() =>
		import("./objects/turning-object").then((module) => module.TurningObject),
	{ ssr: false },
)

type TurningProductProps = {
	product: Pick<ProductSummary, "id" | "pictureDescription" | "availability">
}

// The still picture first, then the object that turns, when there is one and the device can show it
// (AC3.4 to AC3.6).
export function TurningProduct({ product }: TurningProductProps) {
	const id = findObjectId(product.id)
	const [showsObject, setShowsObject] = useState(false)
	const [isReady, setIsReady] = useState(false)
	// Never stored: the object turns again at the next visit.
	const [isPaused, setIsPaused] = useState(false)

	useEffect(() => {
		setShowsObject(canShowScene())
		// Next.js keeps the page in memory when another one opens. A browser only allows a few scenes at
		// once: this one goes, and starts again from the picture if somebody comes back.
		return () => {
			setShowsObject(false)
			setIsReady(false)
			setIsPaused(false)
		}
	}, [])

	return (
		<div className="relative">
			<ProductPorthole availability={product.availability}>
				{/* Always there for a screen reader, which hears its description once. */}
				<ProductPicture
					product={product}
					className={isReady ? "opacity-0" : ""}
				/>
				{id !== undefined && showsObject && (
					<div aria-hidden className="absolute inset-0">
						<SceneBoundary onFail={() => setShowsObject(false)}>
							<TurningObject
								id={id}
								isPaused={isPaused}
								onReady={() => setIsReady(true)}
							/>
						</SceneBoundary>
					</div>
				)}
			</ProductPorthole>
			{showsObject && isReady && (
				<div className="absolute right-[4%] bottom-[4%]">
					<PauseToggle isPaused={isPaused} onPausedChange={setIsPaused} />
				</div>
			)}
		</div>
	)
}
