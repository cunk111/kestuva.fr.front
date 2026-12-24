import type { Place } from "./island-layout"

// Nothing floats yet: every place is on a flat sea.
export function waterHeightAt(
	_place: Place,
	_time: number,
	_waveHeight: number,
) {
	return 0
}

export function floatAt(
	_place: Place & { heading: number },
	_time: number,
	_waveHeight: number,
) {
	return { y: 0, pitch: 0, bank: 0 }
}
