import type { ObjectId } from "./objects/object-ids"

type ClosedSeaChestProps = {
	id: ObjectId
	pictureDescription: string
	className?: string
}

// What waits for the scene, and looks like its first moment (plan 011, D9). The browser itself gives the
// picture of the Product to those who asked for less motion, so that no chest flashes first (D10).
export function ClosedSeaChest({
	id,
	pictureDescription,
	className = "",
}: ClosedSeaChestProps) {
	return (
		<div className="relative aspect-square w-full">
			<picture>
				<source
					media="(prefers-reduced-motion: reduce)"
					srcSet={`/objects/${id}.webp`}
				/>
				<img
					src="/objects/sea-chest-closed.webp"
					// The chest is only decoration: a screen reader hears about the Product (D11).
					alt={pictureDescription}
					className={`absolute whole-porthole motion-reduce:inset-0 motion-reduce:size-full ${className}`}
				/>
			</picture>
		</div>
	)
}
