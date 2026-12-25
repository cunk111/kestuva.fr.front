// Where the porthole and the form stand on the screen, in pixels. The overlay draws the ring there,
// and the camera brings the island behind it, so both read this one place.
export type PortholeLayout = {
	// The form beside the porthole, or under it.
	isStacked: boolean
	centreX: number
	centreY: number
	diameter: number
	formLeft: number
	formTop: number
	formWidth: number
}

const MARGIN = 24
const WIDEST_FORM = 380
// From this width on, there is room for the form beside the porthole.
const NARROWEST_SIDE_BY_SIDE = 700
// Below the menu button.
const TOP_OF_STACKED_PORTHOLE = 76
const GAP_ABOVE_STACKED_FORM = 24
// What the stacked form needs, without its error messages.
const STACKED_FORM_HEIGHT = 420
const SMALLEST_DIAMETER = 120

export function portholeLayout(width: number, height: number): PortholeLayout {
	if (width < NARROWEST_SIDE_BY_SIDE || width < height) {
		const formWidth = Math.min(WIDEST_FORM, width - 2 * MARGIN)
		const room =
			height -
			TOP_OF_STACKED_PORTHOLE -
			GAP_ABOVE_STACKED_FORM -
			STACKED_FORM_HEIGHT
		const diameter = Math.max(SMALLEST_DIAMETER, Math.min(0.68 * width, room))
		return {
			isStacked: true,
			centreX: width / 2,
			centreY: TOP_OF_STACKED_PORTHOLE + diameter / 2,
			diameter,
			formLeft: (width - formWidth) / 2,
			formTop: TOP_OF_STACKED_PORTHOLE + diameter + GAP_ABOVE_STACKED_FORM,
			formWidth,
		}
	}
	const formLeft = Math.min(160, 0.11 * width)
	const formWidth = Math.min(WIDEST_FORM, 0.36 * width)
	const afterForm = formLeft + formWidth + 2 * MARGIN
	const diameter = Math.min(0.755 * height, width - afterForm - MARGIN)
	return {
		isStacked: false,
		centreX: Math.min(
			Math.max(0.685 * width, afterForm + diameter / 2),
			width - MARGIN - diameter / 2,
		),
		centreY: 0.54 * height,
		diameter,
		formLeft,
		formTop: 0,
		formWidth,
	}
}
