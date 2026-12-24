import type { Page } from "@playwright/test"

const STEP_MS = 100

// The longest step the scene takes between two pictures (advanceTime in motion.ts): a longer one
// would be cut, and the scene would fall behind.
export const STEP_SECONDS = STEP_MS / 1_000

function stopClock(step: number) {
	let now = 1_000
	performance.now = () => now
	window.addEventListener("move-time", () => {
		now += step
	})
}

// The scene then moves only when playPictures says so. To be called before the page is opened.
export async function stopTime(page: Page) {
	await page.addInitScript(stopClock, STEP_MS)
}

// Draws that many pictures, STEP_SECONDS apart.
export async function playPictures(page: Page, count: number) {
	await page.evaluate(
		async ({ pictures }) => {
			for (let picture = 0; picture < pictures; picture += 1) {
				window.dispatchEvent(new Event("move-time"))
				await new Promise((resolve) => requestAnimationFrame(resolve))
			}
		},
		{ pictures: count },
	)
}
