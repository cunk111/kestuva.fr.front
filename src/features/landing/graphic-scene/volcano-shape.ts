import { VOLCANO } from "./island-layout"

export type Point = { x: number; y: number; z: number }

export type Facet = readonly [Point, Point, Point]

export const CRATER_RADIUS = 1.35

export const LAVA_HEIGHT = VOLCANO.topHeight - 0.45

export function buildVolcanoFacets(): Facet[] {
	return []
}
