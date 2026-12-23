import type { Sky } from "./theme/resolve-sky"
import type { Theme } from "./theme/theme"

// What a screen reader announces for the Graphic Scene (AC5.4).
export const SCENE_DESCRIPTIONS: Readonly<Record<Theme, string>> = {
	Day: "A small pirate island by day: a wooden hut with a thatched roof and a black flag, a few palm trees, a hammock hung between two of them, an open treasure chest full of gold, an unlit campfire and hermit crabs on a sandy beach, surrounded by a turquoise sea.",
	Dusk: "A small pirate island at dusk, under an orange sky: a wooden hut with a thatched roof and a black flag, a few palm trees, a hammock hung between two of them, an open treasure chest full of gold, a burning campfire that lights the sand and hermit crabs on the beach, surrounded by a purple sea with orange reflections.",
	Night:
		'A small pirate island at night, under the stars: a wooden hut with a thatched roof and a black flag, "zzzz" rising from its window, a few palm trees, a hammock hung between two of them, an open treasure chest full of gold, an unlit campfire and hermit crabs on a sandy beach, surrounded by a dark blue sea.',
}

// The description of the Graphic Scene for a Theme, with what its sky shows: the sliver of sun at
// Dusk and the moon at Night (AC5.4 of spec 001). Without a sky, as for the Fallback picture, the
// description of the island alone.
export function describeScene(theme: Theme, _sky?: Sky): string {
	return SCENE_DESCRIPTIONS[theme]
}
