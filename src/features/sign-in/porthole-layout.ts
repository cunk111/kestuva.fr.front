// Where the Porthole and the form stand on the screen, in pixels. The page draws the ring there, and the
// camera brings the island behind it, so both read this one place (plan 007, D1).
export type PortholeLayout = {
	// The form under the Porthole, rather than beside it.
	isStacked: boolean
	centreX: number
	centreY: number
	// 0 when the screen is too low for the form and a Porthole.
	diameter: number
	// The diameter of the smallest circle around the same centre that holds the whole screen.
	reach: number
	formLeft: number
	formTop: number
	formWidth: number
}

const MARGIN = 24
const WIDEST_FORM = 380
// From this width on, there is room for the form beside the Porthole.
const NARROWEST_SIDE_BY_SIDE = 700
// Below the close button.
const TOP_OF_STACKED_PORTHOLE = 76
const GAP_ABOVE_STACKED_FORM = 24
// The whole form without its messages, and what is enough of it to scroll the rest.
const STACKED_FORM_HEIGHT = 492
const LEAST_FORM_HEIGHT = 300
const SMALLEST_DIAMETER = 120

type Places = Omit<PortholeLayout, "reach">

function stackedLayout(width: number, height: number): Places {
	const formWidth = Math.min(WIDEST_FORM, width - 2 * MARGIN)
	const room = height - TOP_OF_STACKED_PORTHOLE - GAP_ABOVE_STACKED_FORM
	const common = {
		isStacked: true,
		centreX: width / 2,
		formLeft: (width - formWidth) / 2,
		formWidth,
	}
	// A page enlarged by 400 % is as low as this (WCAG 1.4.10): the form matters more than the Porthole.
	if (room < SMALLEST_DIAMETER + LEAST_FORM_HEIGHT) {
		return {
			...common,
			centreY: height / 2,
			diameter: 0,
			formTop: TOP_OF_STACKED_PORTHOLE,
		}
	}
	const diameter = Math.max(
		SMALLEST_DIAMETER,
		Math.min(0.68 * width, room - STACKED_FORM_HEIGHT),
	)
	return {
		...common,
		centreY: TOP_OF_STACKED_PORTHOLE + diameter / 2,
		diameter,
		formTop: TOP_OF_STACKED_PORTHOLE + diameter + GAP_ABOVE_STACKED_FORM,
	}
}

function placesOn(width: number, height: number): Places {
	if (width < NARROWEST_SIDE_BY_SIDE || width <= height) {
		return stackedLayout(width, height)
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

export function portholeLayout(width: number, height: number): PortholeLayout {
	const places = placesOn(width, height)
	const { centreX, centreY } = places
	return {
		...places,
		reach:
			2 *
			Math.hypot(
				Math.max(centreX, width - centreX),
				Math.max(centreY, height - centreY),
			),
	}
}
