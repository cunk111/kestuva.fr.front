// The circle that the seaplane flies by Day: how far from the centre of the island, and how high, in
// scene units.
export type FlightCircle = { radius: number; height: number }

// What the panel of settings changes in development (plan 005, D5).
export type QuoteSettings = {
	isLowerCase: boolean
	facesCamera: boolean
	// Text of the page, over the scene, instead of an object of the scene.
	isHtml: boolean
	// A red ray falls from the words in the scene to the sea, to see where they stand.
	hasRay: boolean
	// The place of the typeface in TRIAL_FONTS.
	font: number
	// In percent of the size that the trial of PR 46 started with.
	size: number
	// How far the first line alone is stretched upwards, in percent, at the same width.
	stretch: number
	// How far the text of the page is moved up, in percent: 100 is against the top of the screen.
	rise: number
	// How far the words in the scene stand behind the centre of the island, in scene units. Their size
	// and place on the screen stay the same in the starting view: only what passes before them changes.
	distance: number
	// How far they are moved to the right and up, in scene units.
	moveX: number
	moveY: number
	seaplaneDistance: number
	seaplaneHeight: number
}

// Tom chose these by eye, with the panel.
export const WIDE_SCREEN_SETTINGS: QuoteSettings = {
	isLowerCase: false,
	facesCamera: false,
	isHtml: false,
	hasRay: false,
	font: 4,
	size: 150,
	stretch: 100,
	rise: 0,
	distance: 14,
	moveX: -8,
	moveY: -4,
	// Wide enough to pass behind the words. On a tall screen, it would be out of the view most of the
	// time (plan 005, D4).
	seaplaneDistance: 22,
	seaplaneHeight: 8,
}
// Words in the scene would go out of a tall screen: they lie over it instead (plan 005, D1).
export const TALL_SCREEN_SETTINGS: QuoteSettings = {
	...WIDE_SCREEN_SETTINGS,
	isHtml: true,
	rise: 50,
	seaplaneDistance: 12,
	seaplaneHeight: 7,
}

export const quoteSettings = (isTallScreen: boolean) =>
	isTallScreen ? TALL_SCREEN_SETTINGS : WIDE_SCREEN_SETTINGS

export const flightCircle = ({
	seaplaneDistance,
	seaplaneHeight,
}: QuoteSettings): FlightCircle => ({
	radius: seaplaneDistance,
	height: seaplaneHeight,
})
