import type { ReactNode } from "react"
import type { ProductSummary } from "./product-summary"

// The ring goes around a square of 100 by 100.
const RING = { cx: 50, cy: 50, r: 47.25, fill: "none", strokeWidth: 5.5 }
// From this number down, the back says how many are left. Around the ring, in hundredths, each one has its
// piece of wood, with a gap after it.
const PIECES = 5
const GAP = 1.4

type ProductPortholeProps = {
	availability: ProductSummary["availability"]
	// The picture of the Product, and the object that turns over it.
	children: ReactNode
}

// A Product in front of the sea. The ring also shows the stock, in a drawing that adds nothing to the words
// under it: a screen reader only hears those (plan 010, D22, D23).
export function ProductPorthole({
	availability,
	children,
}: ProductPortholeProps) {
	const isSoldOut = availability.kind === "sold-out"
	return (
		<div className="relative aspect-square w-full">
			<div className="absolute inset-[5%] grid place-items-center overflow-hidden rounded-full bg-porthole-sky">
				<svg
					viewBox="0 0 100 100"
					aria-hidden="true"
					className="absolute inset-0 size-full"
				>
					<path
						d="M0 68 18 66 37 69 58 66 80 69 100 67V100H0Z"
						className="fill-porthole-sea"
					/>
					<path
						d="M0 82 22 78 46 83 70 79 100 83V100H0Z"
						className="fill-porthole-deep-sea"
					/>
				</svg>
				<div
					className={`relative w-[76%] ${isSoldOut ? "opacity-60 grayscale-75" : ""}`}
				>
					{children}
				</div>
			</div>
			<svg
				viewBox="0 0 100 100"
				aria-hidden="true"
				className="absolute inset-0 size-full -rotate-90"
			>
				{availability.kind === "in-stock" ? (
					<circle {...RING} data-slot="wood" className="stroke-porthole-wood" />
				) : (
					<circle {...RING} className="stroke-glass-line opacity-35" />
				)}
				{availability.kind === "low-stock" &&
					Array.from(
						{ length: Math.min(availability.left, PIECES) },
						(_, piece) => (
							<circle
								// biome-ignore lint/suspicious/noArrayIndexKey: a piece of wood is nothing but its place.
								key={piece}
								{...RING}
								data-slot="wood"
								pathLength={100}
								strokeDasharray={`${100 / PIECES - GAP} 100`}
								strokeDashoffset={-(piece * (100 / PIECES) + GAP / 2)}
								className="stroke-porthole-wood"
							/>
						),
					)}
			</svg>
			{isSoldOut && <PirateFlag />}
		</div>
	)
}

// Planted on the ring of a Product that is sold out. Its pale edge keeps it visible at Night.
function PirateFlag() {
	return (
		<svg
			viewBox="0 0 44 44"
			aria-hidden="true"
			data-slot="flag"
			className="absolute -top-[7%] right-0 w-[34%] rotate-12"
		>
			<path
				d="M8 4v38"
				stroke="#8f5a34"
				strokeWidth="2.5"
				strokeLinecap="round"
			/>
			<path
				d="M9.5 5 20 7l10-2 11 2-1.5 9L41 24l-11-1.5L20 24.5 9.5 23Z"
				fill="#2e2a30"
				stroke="#f4f0dc"
				strokeOpacity="0.55"
				strokeWidth="0.75"
				strokeLinejoin="round"
			/>
			<path
				d="m18.5 18.5 13 3.5m0-3.5-13 3.5"
				stroke="#f4f0dc"
				strokeWidth="1.5"
				strokeLinecap="round"
			/>
			<path
				d="M25 8.2c3 0 4.8 1.9 4.8 4.3 0 1.6-.8 2.7-1.9 3.4v2h-5.8v-2c-1.1-.7-1.9-1.8-1.9-3.4 0-2.4 1.8-4.3 4.8-4.3Z"
				fill="#f4f0dc"
			/>
			<circle cx="23" cy="13" r="1.2" fill="#2e2a30" />
			<circle cx="27" cy="13" r="1.2" fill="#2e2a30" />
		</svg>
	)
}
