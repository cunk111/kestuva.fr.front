export type Place = { x: number; z: number }

export const ISLAND_RADIUS = 5
export const HUT: Place = { x: ISLAND_RADIUS, z: 0 }
export const PALM_TREES: readonly Place[] = []

export function outlineRadius(angle: number) {
	return angle
}
