"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { PauseToggle } from "@/features/low-poly/pause-toggle"
import { SceneBoundary } from "@/features/low-poly/scene-boundary"
import { canShowScene } from "@/features/low-poly/scene-support"
import { ClosedSeaChest } from "./closed-sea-chest"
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

const ChestScene = dynamic(
	() => import("./objects/chest-scene").then((module) => module.ChestScene),
	{ ssr: false },
)

type TurningProductProps = {
	product: Pick<ProductSummary, "id" | "pictureDescription" | "availability">
}

// A closed Sea chest first, then the scene where the Product comes out of it and turns (spec 011). Without
// an object, or on a device that cannot show it, a still picture of the Product.
export function TurningProduct({ product }: TurningProductProps) {
	const id = findObjectId(product.id)
	// Unknown until the page runs in the browser.
	const [showsScene, setShowsScene] = useState<boolean>()
	const [isReady, setIsReady] = useState(false)
	// Never stored: everything moves again at the next visit.
	const [isPaused, setIsPaused] = useState(false)

	useEffect(() => {
		setShowsScene(canShowScene())
		// Next.js keeps the page in memory when another one opens. A browser only allows a few scenes at
		// once: this one goes, and starts again from the picture if somebody comes back.
		return () => {
			setShowsScene(undefined)
			setIsReady(false)
			setIsPaused(false)
		}
	}, [])

	// This chest is a Product, and does not come out of another one.
	const comesOutOfChest = id !== undefined && id !== "empty-treasure-chest"
	const Scene = comesOutOfChest ? ChestScene : TurningObject
	// Always there for a screen reader, which hears its description once.
	const pictureClassName = isReady ? "opacity-0" : ""

	return (
		<div className="relative">
			<ProductPorthole availability={product.availability}>
				{comesOutOfChest && showsScene !== false ? (
					<ClosedSeaChest
						id={id}
						pictureDescription={product.pictureDescription}
						className={pictureClassName}
					/>
				) : (
					<ProductPicture product={product} className={pictureClassName} />
				)}
				{id !== undefined && showsScene && (
					<div
						aria-hidden
						className={`absolute ${comesOutOfChest ? "whole-porthole" : "inset-0"}`}
					>
						<SceneBoundary onFail={() => setShowsScene(false)}>
							<Scene
								id={id}
								isPaused={isPaused}
								onReady={() => setIsReady(true)}
							/>
						</SceneBoundary>
					</div>
				)}
			</ProductPorthole>
			{showsScene && isReady && (
				<div className="absolute right-[4%] bottom-[4%]">
					<PauseToggle isPaused={isPaused} onPausedChange={setIsPaused} />
				</div>
			)}
		</div>
	)
}
