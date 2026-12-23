"use client"

import type { TiltLimit } from "./view-angle"

type TiltControlsProps = {
	// Steps up; a step down is -1.
	onTilt: (steps: number) => void
	limit?: TiltLimit | undefined
}

export function TiltControls(_props: TiltControlsProps) {
	return null
}
