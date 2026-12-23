import type { HERMIT_CRABS } from "./island-layout"

export type HermitCrabPlace = (typeof HERMIT_CRABS)[number]

export function advanceTime(time: number, _: number) {
	return time
}

export function hermitCrabAt({ x, z, rotation }: HermitCrabPlace, _: number) {
	return { x, z, rotation }
}

export function flickerAt(_: number) {
	return 0
}

export function sleepBubbleAt(_: number) {
	return { right: 0, up: 0, out: 0, size: 0, opacity: 1 }
}
