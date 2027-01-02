"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import { PauseToggle } from "@/features/low-poly/pause-toggle"
import { SceneBoundary } from "@/features/low-poly/scene-boundary"
import { canShowScene } from "@/features/low-poly/scene-support"
import { ClosedChest } from "./closed-chest"
import { EMPTY_CHEST, findObjectId } from "./objects/object-ids"
import { ProductPicture } from "./product-picture"
import { ProductPorthole } from "./product-porthole"
import type { ProductSummary } from "./product-summary"

// Loaded on its own, in the browser only: three.js is heavy, and the page is complete without it.
const ChestScene = dynamic(
	() => import("./objects/chest-scene").then((module) => module.ChestScene),
	{ ssr: false },
)

const SootScene = dynamic(
	() => import("./soot/soot-scene").then((module) => module.SootScene),
	{ ssr: false },
)

type TurningProductProps = {
	product: Pick<ProductSummary, "id" | "pictureDescription" | "availability">
}

// A closed chest first, then the scene where it opens (spec 011). Without an object, or on a device that
// cannot show it, a still picture of the Product.
export function TurningProduct({ product }: TurningProductProps) {
	const id = findObjectId(product.id)
	// Unknown until the page runs in the browser.
	const [showsScene, setShowsScene] = useState<boolean>()
	const [isReady, setIsReady] = useState(false)
	// Never stored: everything moves again at the next visit.
	const [isPaused, setIsPaused] = useState(false)

	// The Soot balls leave once, then their scene goes (plan 011, D4).
	const [hasSootLeft, setHasSootLeft] = useState(false)
	const clock = useRef(0)
	const porthole = useRef<HTMLDivElement>(null)

	useEffect(() => {
		setShowsScene(canShowScene())
		// Next.js keeps the page in memory when another one opens. A browser only allows a few scenes at
		// once: this one goes, and starts again from the picture if somebody comes back.
		return () => {
			setShowsScene(undefined)
			setIsReady(false)
			setIsPaused(false)
			setHasSootLeft(false)
			clock.current = 0
		}
	}, [])

	// Always there for a screen reader, which hears its description once.
	const pictureClassName = isReady ? "opacity-0" : ""

	return (
		<div ref={porthole} className="relative">
			<ProductPorthole availability={product.availability}>
				{id !== undefined && showsScene !== false ? (
					<ClosedChest
						id={id}
						pictureDescription={product.pictureDescription}
						className={pictureClassName}
					/>
				) : (
					<ProductPicture product={product} className={pictureClassName} />
				)}
				{id !== undefined && showsScene && (
					<div aria-hidden className="absolute whole-porthole">
						<SceneBoundary onFail={() => setShowsScene(false)}>
							<ChestScene
								id={id}
								isPaused={isPaused}
								clock={clock}
								onReady={() => setIsReady(true)}
							/>
						</SceneBoundary>
					</div>
				)}
			</ProductPorthole>
			{id === EMPTY_CHEST && showsScene && !hasSootLeft && (
				<SceneBoundary onFail={() => setHasSootLeft(true)}>
					<SootScene
						isPaused={isPaused}
						clock={clock}
						porthole={porthole}
						onLeft={() => setHasSootLeft(true)}
					/>
				</SceneBoundary>
			)}
			{showsScene && isReady && (
				<div className="absolute right-[4%] bottom-[4%]">
					<PauseToggle isPaused={isPaused} onPausedChange={setIsPaused} />
				</div>
			)}
		</div>
	)
}
