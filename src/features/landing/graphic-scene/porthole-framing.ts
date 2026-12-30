import type { PortholeLayout } from "@/features/sign-in/porthole-layout"

export function frameInPorthole(
	_layout: PortholeLayout,
	_screen: { width: number; height: number; distance: number },
	_framing: number,
) {
	return { zoom: 1, x: 0, y: 0 }
}
