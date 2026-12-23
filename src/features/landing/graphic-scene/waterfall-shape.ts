import { LAKE_LEVEL, VOLCANO, WATERFALL } from "./island-layout"
import { GROOVE_BOTTOM, type Point, slopeDistance } from "./volcano-shape"

export const SPRING_HEIGHT = VOLCANO.topHeight * 0.64
const STEPS = 14
// How far the water stands out of the rock.
const THICKNESS = 0.09
// The last point is under the water of the lake, so that no edge shows.
const UNDER_WATER = 0.08

const angleOf = ({ x, z }: { x: number; z: number }) =>
	Math.atan2(z - VOLCANO.z, x - VOLCANO.x)

// The middle of the waterfall, from its spring to the lake. It follows the slope, but never comes
// back towards the volcano: over a hollow of the rock, it falls straight down.
export function waterfallPath(): Point[] {
	const end = Math.hypot(WATERFALL.to.x - VOLCANO.x, WATERFALL.to.z - VOLCANO.z)
	const start = angleOf(WATERFALL.from)
	const turn = angleOf(WATERFALL.to) - start
	let away = 0
	return Array.from({ length: STEPS + 1 }, (_, step) => {
		const share = step / STEPS
		const y = SPRING_HEIGHT + (LAKE_LEVEL - UNDER_WATER - SPRING_HEIGHT) * share
		const angle = start + turn * share
		const slope = slopeDistance(angle, Math.max(y, LAKE_LEVEL)) + THICKNESS
		away = step === STEPS ? Math.max(away, end) : Math.max(away, slope)
		return {
			x: VOLCANO.x + Math.cos(angle) * away,
			y,
			z: VOLCANO.z + Math.sin(angle) * away,
		}
	})
}

// Half the width of the water: nearly the bottom of the groove, so it widens on its way down.
export const waterfallHalfWidth = ({ x, z }: Point) =>
	Math.hypot(x - VOLCANO.x, z - VOLCANO.z) * GROOVE_BOTTOM * 0.92
