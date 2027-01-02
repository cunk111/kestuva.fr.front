import type { RefObject } from "react"

export type SootSceneProps = {
	isPaused: boolean
	clock: RefObject<number>
	porthole: RefObject<HTMLElement | null>
	onLeft: () => void
}

export function SootScene(_props: SootSceneProps) {
	return null
}
