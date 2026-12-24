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

export const ISLAND_RADIUS = 9

export const HUT: TurnedPlace = { x: 0.1, z: 3, rotation: -0.36 }

export const TREASURE_CHEST: TurnedPlace = { x: -1.9, z: 4.8, rotation: 0.5 }

export const CAMPFIRE: Place = { x: 1.4, z: 5.5 }

// The foot of the volcano is a circle; its top stands this high above the sea.
export const VOLCANO = { x: 1.8, z: -2.75, radius: 4.3, topHeight: 7 } as const

// The sand gets a hollow here, for the water of the lake.
export const LAKE = { x: -2.35, z: 0.08, radius: 2.4 } as const

// Down the left flank of the volcano, from a cave below its rim to the lake.
export const WATERFALL: { from: Place; to: Place } = {
	from: { x: 0.32, z: -1.74 },
	to: { x: -1.38, z: -0.57 },
}

// From the sand to the left of the hut, out over the sea towards the viewer.
export const DOCK = {
	x: -4.7,
	z: 3.9,
	rotation: -0.35,
	length: 5.6,
	width: 0.9,
} as const

// Where the seaplane moors: across the end of the dock, which meets its hull between the wing and the
// tail (plan 004, D5). Its nose points along the shore, to the right as seen from the hut.
const MOORING_BEYOND_THE_DOCK = 0.5
const MOORING_AHEAD = 0.92
export const MOORING = {
	x:
		DOCK.x +
		Math.sin(DOCK.rotation) * (DOCK.length + MOORING_BEYOND_THE_DOCK) +
		Math.cos(DOCK.rotation) * MOORING_AHEAD,
	z:
		DOCK.z +
		Math.cos(DOCK.rotation) * (DOCK.length + MOORING_BEYOND_THE_DOCK) -
		Math.sin(DOCK.rotation) * MOORING_AHEAD,
	heading: DOCK.rotation + Math.PI / 2,
} as const

// Across the water's edge, on the far side of the island.
export const DERELICT_BOAT = {
	x: 3.8,
	z: -7.72,
	rotation: 0.6,
	length: 2.8,
} as const

export const PALM_TREES: readonly PalmTreePlace[] = [
	// Around the hut. The first two hold the hammock.
	{ x: 2.9, z: 2.05, height: 3.9, leanAngle: -0.35, lean: 1, seed: 11 },
	{ x: 3.75, z: 4.1, height: 2.7, leanAngle: 0.5, lean: 0.75, seed: 37 },
	{ x: -4.1, z: 2.3, height: 3.6, leanAngle: 2.75, lean: 0.95, seed: 23 },
	// To the right of the volcano.
	{ x: 5.55, z: 0.65, height: 4.6, leanAngle: 0.1, lean: 1.2, seed: 41 },
	{ x: 5.35, z: 2.05, height: 3.3, leanAngle: 0.7, lean: 0.9, seed: 59 },
	{ x: 6, z: -0.8, height: 3.9, leanAngle: -0.9, lean: 0.8, seed: 67 },
	// Behind the lake, to the left of the volcano.
	{ x: -2.9, z: -3.3, height: 4.8, leanAngle: 3.6, lean: 1.1, seed: 71 },
	{ x: -4.2, z: -3.2, height: 3.5, leanAngle: 3.1, lean: 1, seed: 79 },
	{ x: -3.1, z: -4.7, height: 4, leanAngle: 4.4, lean: 0.9, seed: 97 },
	// Along the left shore.
	{ x: -6, z: -0.6, height: 4.2, leanAngle: 3.3, lean: 1.1, seed: 101 },
	{ x: -5.8, z: 1.1, height: 3, leanAngle: 2.8, lean: 0.9, seed: 107 },
	{ x: -5.3, z: -1.9, height: 3.1, leanAngle: 3.5, lean: 0.8, seed: 113 },
]

// Leaves of a palm tree without a trunk, around the lake. "size" is the length of the leaves.
export const BUSHES: readonly (Place & { size: number; seed: number })[] = [
	{ x: -1.95, z: 2.8, size: 0.62, seed: 17 },
	{ x: -3.2, z: 2.75, size: 0.85, seed: 29 },
	{ x: -4.7, z: 1.4, size: 0.75, seed: 43 },
	{ x: -5, z: 0.25, size: 0.6, seed: 61 },
	{ x: -4.65, z: -1.3, size: 0.8, seed: 83 },
	{ x: -3.45, z: -2.4, size: 0.7, seed: 103 },
]

// The hammock hangs between two of the palm trees above, given by their position in the list.
export const HAMMOCK = { between: [0, 1], height: 1.3 } as const

export const HERMIT_CRABS: readonly (TurnedPlace & { seed: number })[] = [
	{ x: -0.4, z: 6, rotation: 0.7, seed: 7 },
	{ x: 3.2, z: 5.2, rotation: -0.9, seed: 14 },
]

// "size" is half the width of the rock.
export const ROCKS: readonly (TurnedPlace & {
	size: number
	seed: number
})[] = [
	{ x: 4.8, z: 4.9, rotation: 0.4, size: 0.5, seed: 5 },
	{ x: -6.3, z: 2.4, rotation: 1.9, size: 0.6, seed: 13 },
	{ x: 4.4, z: 1.5, rotation: 2.6, size: 0.55, seed: 19 },
	{ x: -1.8, z: -6.25, rotation: 5.1, size: 0.65, seed: 31 },
]

const OUTLINE_WAVES = [
	{ lobes: 2, size: 0.075, shift: 3.4 },
	{ lobes: 3, size: 0.05, shift: 4.6 },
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
const LAKE_DEPTH = 0.45
// The bottom of the lake is flat up to this share of its radius, then rises to the shore.
const LAKE_BOTTOM = 0.55

// Height of the sand without the hollow of the lake. The top is a gentle dome; past the edge, the
// beach drops into the water, which it meets exactly on the outline.
function domeHeight({ x, z }: Place) {
	const share = Math.hypot(x, z) / outlineRadius(Math.atan2(z, x))
	if (share <= EDGE_OF_BEACH) {
		const dome = 1 - (share / EDGE_OF_BEACH) ** 2
		return BEACH_HEIGHT + (TOP_OF_ISLAND_HEIGHT - BEACH_HEIGHT) * dome
	}
	const drop = (share - EDGE_OF_BEACH) / (1 - EDGE_OF_BEACH)
	return BEACH_HEIGHT * (1 - drop ** 1.6)
}

function lakeDepth({ x, z }: Place) {
	const share = Math.hypot(x - LAKE.x, z - LAKE.z) / LAKE.radius
	const rise = Math.min(Math.max((1 - share) / (1 - LAKE_BOTTOM), 0), 1)
	return LAKE_DEPTH * rise * rise * (3 - 2 * rise)
}

export function groundHeight(place: Place) {
	return domeHeight(place) - lakeDepth(place)
}

// How high the water of the lake stands above the sea.
export const LAKE_LEVEL =
	domeHeight({ x: LAKE.x - LAKE.radius, z: LAKE.z }) - 0.14
