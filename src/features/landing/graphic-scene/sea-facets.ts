export type Point = { x: number; y: number; z: number }

export type Facet = readonly [Point, Point, Point]

export const SEA_RADIUS = 420

export function buildSeaFacets(): Facet[] {
	return []
}
