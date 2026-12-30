import type { Sky } from "@/features/theme/resolve-sky"
import type { Theme } from "@/features/theme/theme"
import type { Direction } from "../starting-view"

// What a Theme changes in the Graphic Scene (D13). Scene components read these settings and never
// ask which Theme is active. Directions are designed for the starting view of spec 001; the scene
// turns them with the starting view (plan 002, D9).

export type ThemeSettings = {
	sky: {
		top: string
		horizon: string
		cloud: string
		cloudShade: string
		hasStars: boolean
		// The disc of the sun, or the lit part of the moon at Night (plan 002, D10, D11).
		disc: string
		// The unlit part of the moon, a little brighter than the sky behind it: the whole disc stays
		// readable, even on the night of a new moon.
		discShade: string
	}
	// The light that casts shadows: the moon at Night. It comes from the sun or the moon (plan 002, D3).
	sun: { color: string; intensity: number }
	ambient: { sky: string; ground: string; intensity: number }
	sea: {
		shallow: string
		middle: string
		deep: string
		// What the sea turns into towards the horizon, and what the water reflects there (plan 004, D9).
		// By Day, the colour of the sky at the horizon: the sea melts into it.
		far: string
		foam: string
		glint: string
		// Where the light reflected by the water comes from. It is not the sun's direction: by Day the
		// sun stands on the viewer's side, to light the island, and its true reflection would fall
		// outside the starting view.
		glintDirection: Direction
		// How wide the trail of reflections is, from 0 (none) to 1.
		glintWidth: number
		// How much brighter or darker a facet gets when it leans towards the light or away from it.
		contrast: number
		// How high the waves rise, as a share of the height of the facets: 1.25 is the sea of spec 001.
		waveHeight: number
		// How bright the facets get when they catch the light for a moment, from 0 (never) to 1.
		glitter: number
		// Whether the glint and the glitter come from the sun or the moon, rather than from the
		// glintDirection, of which only the height is then kept (plan 002, D14).
		glintFollowsSky: boolean
	}
	// The fresh water of the waterfall and the lake: a milky turquoise by Day (plan 003, D7).
	lake: { shallow: string; deep: string; foam: string }
	// The smoke of the volcano (plan 003, D15).
	smoke: string
	isCampfireLit: boolean
	isSomeoneAsleep: boolean
	// Whether the red fish jump out of the lake, and the hearts rise from it (plan 004, D6).
	areFishJumping: boolean
	areHeartsRising: boolean
	// Whether the lava glows and lights the top of the volcano (plan 003, D6).
	isLavaLighting: boolean
}

const DAY: ThemeSettings = {
	sky: {
		top: "#4aa6d8",
		horizon: "#d9efe9",
		cloud: "#ffffff",
		cloudShade: "#c3dcea",
		hasStars: false,
		disc: "#fff8e0",
		discShade: "#fff8e0",
	},
	sun: { color: "#fff3da", intensity: 2.8 },
	ambient: { sky: "#e9e6f6", ground: "#dcc090", intensity: 1.95 },
	sea: {
		shallow: "#8fdcc6",
		middle: "#4fb9b3",
		deep: "#2b8fa6",
		far: "#d9efe9",
		foam: "#ffffff",
		glint: "#fff8e2",
		glintDirection: [-0.36, 0.38, -0.85],
		glintWidth: 0.018,
		contrast: 0.55,
		waveHeight: 1.25,
		glitter: 0,
		glintFollowsSky: false,
	},
	lake: { shallow: "#93dbe4", deep: "#35a3c6", foam: "#ffffff" },
	smoke: "#f6f3ee",
	isCampfireLit: false,
	isSomeoneAsleep: false,
	areFishJumping: true,
	areHeartsRising: false,
	isLavaLighting: false,
}

const DUSK: ThemeSettings = {
	sky: {
		top: "#5c4880",
		horizon: "#ff9a52",
		cloud: "#ffbe8a",
		cloudShade: "#a86a8a",
		hasStars: false,
		disc: "#ffd98c",
		discShade: "#ffd98c",
	},
	sun: { color: "#ff9848", intensity: 2.3 },
	ambient: { sky: "#a99ad6", ground: "#b98472", intensity: 1.35 },
	sea: {
		shallow: "#c99a94",
		middle: "#7d6f9e",
		deep: "#4b4d86",
		far: "#b8402a",
		foam: "#ffe3cc",
		glint: "#ffa04f",
		glintDirection: [-0.3, 0.2, -0.93],
		glintWidth: 0.038,
		contrast: 0.26,
		waveHeight: 2.3,
		glitter: 0.7,
		glintFollowsSky: true,
	},
	lake: { shallow: "#c3a9b8", deep: "#5d78ae", foam: "#ffe9da" },
	smoke: "#e8b9a4",
	isCampfireLit: true,
	isSomeoneAsleep: false,
	areFishJumping: false,
	areHeartsRising: true,
	isLavaLighting: true,
}

const NIGHT: ThemeSettings = {
	sky: {
		top: "#0b1433",
		horizon: "#33507f",
		cloud: "#5a6f9f",
		cloudShade: "#2c3b68",
		hasStars: true,
		disc: "#f4f0dc",
		discShade: "#43598a",
	},
	sun: { color: "#a9c4ff", intensity: 1.25 },
	ambient: { sky: "#6f86c9", ground: "#4a4a70", intensity: 0.95 },
	sea: {
		shallow: "#285567",
		middle: "#153754",
		deep: "#0c1c3a",
		far: "#10244d",
		foam: "#b9cdea",
		glint: "#9fb8ea",
		glintDirection: [-0.36, 0.38, -0.85],
		glintWidth: 0.012,
		contrast: 0.5,
		waveHeight: 2.3,
		glitter: 0.6,
		glintFollowsSky: true,
	},
	lake: { shallow: "#4d93b3", deep: "#1f5c8c", foam: "#aac5e8" },
	smoke: "#8792b4",
	isCampfireLit: false,
	isSomeoneAsleep: true,
	areFishJumping: false,
	areHeartsRising: false,
	isLavaLighting: true,
}

// The Day while the sun is low, just after sunrise or just before sunset (AC1.1).
const LOW_SUN_DAY: ThemeSettings = {
	...DAY,
	sky: {
		...DAY.sky,
		top: "#7fa9d6",
		horizon: "#f7d0d3",
		cloud: "#fff0f0",
		cloudShade: "#dcbcd0",
	},
	sun: { color: "#ffd6b8", intensity: 2.6 },
	ambient: { ...DAY.ambient, sky: "#f0dce6" },
	sea: {
		...DAY.sea,
		shallow: "#e6c2cb",
		middle: "#a9adc8",
		deep: "#6f8db0",
		far: "#f7d0d3",
		foam: "#fff4f4",
		glint: "#ffe0d0",
	},
	lake: { shallow: "#d5e3e4", deep: "#63b2cd", foam: "#fff6f4" },
}

export const THEME_SETTINGS: Readonly<Record<Theme, ThemeSettings>> = {
	Day: DAY,
	Dusk: DUSK,
	Night: NIGHT,
}

// The settings of a Theme for the sky the page opened with.
export function themeSettings(theme: Theme, sky: Sky): ThemeSettings {
	return theme === "Day" && sky.kind === "sun" && sky.isLow
		? LOW_SUN_DAY
		: THEME_SETTINGS[theme]
}
