// The one place that says how big the island is and where everything stands (D14). Distances are
// in scene units; x points right, z points towards the starting view, y points up from the sea.

export type Place = { x: number; z: number }

// "rotation" turns an object around the vertical axis. At 0, it faces the starting view.
export type TurnedPlace = Place & { rotation: number }

export type PalmTreePlace = Place & {
	height: number
	// Where the trunk leans, as an angle around the vertical axis, and how far its top goes.
	leanAngle: number
	lean: number
	seed: number
}

export const ISLAND_RADIUS = 5

export const HUT: TurnedPlace = {
	x: -0.35,
	z: -0.75,
	rotation: -0.36,
}

export const PALM_TREES: readonly PalmTreePlace[] = [
	{ x: 1.7, z: -1.75, height: 4.7, leanAngle: -0.35, lean: 1.15, seed: 11 },
	{ x: -2.7, z: -1.3, height: 3.6, leanAngle: 2.75, lean: 0.95, seed: 23 },
	{ x: 2.7, z: 0.35, height: 2.5, leanAngle: 0.5, lean: 0.75, seed: 37 },
]

// The hammock hangs between two of the palm trees above, given by their position in the list.
export const HAMMOCK = { between: [0, 2], height: 1.3 } as const

export const TREASURE_CHEST: TurnedPlace = { x: -2.35, z: 1.05, rotation: 0.5 }

export const CAMPFIRE: Place = { x: 0.95, z: 2.15 }

export const HERMIT_CRABS: readonly (TurnedPlace & { seed: number })[] = [
	{ x: -0.75, z: 2.6, rotation: 0.7, seed: 7 },
	{ x: 2.75, z: 1.75, rotation: -0.9, seed: 14 },
	{ x: 0.2, z: -3, rotation: 2.6, seed: 21 },
]

export const ROCKS: readonly (TurnedPlace & {
	size: number
	seed: number
})[] = []

// The foot of the volcano is a circle; its top stands this high above the sea.
export const VOLCANO = { x: 0, z: 0, radius: 3, topHeight: 7 } as const

// The sand gets a hollow here, for the water of the lake.
export const LAKE = { x: 0, z: 0, radius: 1.5 } as const

const OUTLINE_WAVES = [
	{ lobes: 2, size: 0.075, shift: 0.5 },
	{ lobes: 3, size: 0.05, shift: 2.1 },
	{ lobes: 5, size: 0.02, shift: 4.4 },
]
const OUTLINE_MEAN = 1 - OUTLINE_WAVES.reduce((sum, wave) => sum + wave.size, 0)

// Distance from the centre of the island to the water's edge, in the direction of an angle.
export function outlineRadius(angle: number) {
	return (
		ISLAND_RADIUS *
		OUTLINE_WAVES.reduce(
			(radius, { lobes, size, shift }) =>
				radius + size * Math.sin(lobes * angle + shift),
			OUTLINE_MEAN,
		)
	)
}

const BEACH_HEIGHT = 0.5
const TOP_OF_ISLAND_HEIGHT = 0.8
const EDGE_OF_BEACH = 0.88

// Height of the sand. The top is a gentle dome; past the edge, the beach drops into the water,
// which it meets exactly on the outline.
export function groundHeight({ x, z }: Place) {
	const share = Math.hypot(x, z) / outlineRadius(Math.atan2(z, x))
	if (share <= EDGE_OF_BEACH) {
		const dome = 1 - (share / EDGE_OF_BEACH) ** 2
		return BEACH_HEIGHT + (TOP_OF_ISLAND_HEIGHT - BEACH_HEIGHT) * dome
	}
	const drop = (share - EDGE_OF_BEACH) / (1 - EDGE_OF_BEACH)
	return BEACH_HEIGHT * (1 - drop ** 1.6)
}
