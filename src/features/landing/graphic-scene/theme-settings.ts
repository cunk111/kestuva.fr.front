import type { Theme } from "../theme/theme"

// What a Theme changes in the Graphic Scene (D13). Scene components read these settings and never
// ask which Theme is active.

type Direction = readonly [x: number, y: number, z: number]

export type ThemeSettings = {
	sky: { top: string; horizon: string; cloud: string; cloudShade: string }
	sun: { direction: Direction; color: string; intensity: number }
	ambient: { sky: string; ground: string; intensity: number }
	sea: {
		shallow: string
		middle: string
		deep: string
		foam: string
		glint: string
		// Where the light reflected by the water comes from. It is not the sun's direction: the sun
		// stands on the viewer's side, to light the front of the hut, and its true reflection would
		// fall outside the starting view.
		glintDirection: Direction
	}
	isCampfireLit: boolean
	isSomeoneAsleep: boolean
}

export const DAY_SETTINGS: ThemeSettings = {
	sky: {
		top: "#4aa6d8",
		horizon: "#d9efe9",
		cloud: "#ffffff",
		cloudShade: "#c3dcea",
	},
	sun: { direction: [-0.68, 0.8, 0.3], color: "#fff3da", intensity: 2.8 },
	ambient: { sky: "#e9e6f6", ground: "#dcc090", intensity: 1.95 },
	sea: {
		shallow: "#8fdcc6",
		middle: "#4fb9b3",
		deep: "#2b8fa6",
		foam: "#ffffff",
		glint: "#fff8e2",
		glintDirection: [-0.36, 0.38, -0.85],
	},
	isCampfireLit: false,
	isSomeoneAsleep: false,
}

export const THEME_SETTINGS: Readonly<Record<Theme, ThemeSettings>> = {
	Day: DAY_SETTINGS,
	Dusk: DAY_SETTINGS,
	Night: DAY_SETTINGS,
}
