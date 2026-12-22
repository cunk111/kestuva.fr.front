import type { Theme } from "./theme/theme"

// What a screen reader announces for the Graphic Scene (AC5.4).
export const SCENE_DESCRIPTIONS: Readonly<Record<Theme, string>> = {
	Day: "A small pirate island by day: a wooden hut with a thatched roof and a black flag, a few palm trees, a hammock hung between two of them, an open treasure chest full of gold, an unlit campfire and hermit crabs on a sandy beach, surrounded by a turquoise sea.",
	Dusk: "A small pirate island at dusk, under an orange sky: a wooden hut with a thatched roof and a black flag, a few palm trees, a hammock hung between two of them, an open treasure chest full of gold, a burning campfire that lights the sand and hermit crabs on the beach, surrounded by a purple sea with orange reflections.",
	Night:
		'A small pirate island at night, under the stars: a wooden hut with a thatched roof and a black flag, "zzzz" rising from its window, a few palm trees, a hammock hung between two of them, an open treasure chest full of gold, an unlit campfire and hermit crabs on a sandy beach, surrounded by a dark blue sea.',
}
