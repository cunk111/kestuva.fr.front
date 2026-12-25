import type { PortholeLayout } from "@/features/sign-in/porthole-layout"
import { STARTING_HEIGHT } from "../view-angle"
import { cameraAim } from "./camera-aim"
import { VERTICAL_FIELD_OF_VIEW_DEGREES } from "./camera-framing"

// The point of the scene behind the centre of the porthole: this high above the centre of the
// island, between the hut and the top of the volcano.
const CENTRE_HEIGHT = 2.6
// How much of the scene the porthole shows, in scene units. On a phone, it is closer to the island.
const SHOWN = { beside: 17, stacked: 13.5 }

const HALF_HEIGHT_AT_DISTANCE_1 = Math.tan(
	(VERTICAL_FIELD_OF_VIEW_DEGREES * Math.PI) / 360,
)

// How far to move and zoom the picture, so that the island goes from the middle of the screen (0)
// to the porthole (1). In pixels, right and down.
export function frameInPorthole(
	layout: PortholeLayout,
	screen: { width: number; height: number; distance: number },
	framing: number,
) {
	const pixelsPerUnit =
		screen.height / (2 * HALF_HEIGHT_AT_DISTANCE_1 * screen.distance)
	const shown = layout.isStacked ? SHOWN.stacked : SHOWN.beside
	const fullZoom = layout.diameter / (shown * pixelsPerUnit)

	// Where that point is without any move, below the middle of the screen.
	const pointAngle = Math.atan2(
		Math.sin(STARTING_HEIGHT) * screen.distance - CENTRE_HEIGHT,
		Math.cos(STARTING_HEIGHT) * screen.distance,
	)
	const below =
		(Math.tan(pointAngle - cameraAim(STARTING_HEIGHT)) /
			HALF_HEIGHT_AT_DISTANCE_1) *
		(screen.height / 2)

	return {
		zoom: 1 + (fullZoom - 1) * framing,
		x: (layout.centreX - screen.width / 2) * framing,
		y: (layout.centreY - screen.height / 2 - below * fullZoom) * framing,
	}
}
