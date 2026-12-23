import { createHash } from "node:crypto"
import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"
import { fixRandom } from "./fix-random"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

// So wide that three pictures show the sky all around the island: each one covers 127°.
const WIDE_SCREEN = { width: 800, height: 125 }

// The scene moves only when the test says so: otherwise the view would have turned by another
// angle at each opening, and two pictures of the same sky would never be the same.
function stopTime() {
	let now = 1_000
	performance.now = () => now
	window.addEventListener("move-time", () => {
		now += 100
	})
}

// Long enough for the view to finish turning or tilting.
async function letTheViewMove(page: Page) {
	await page.evaluate(async () => {
		for (let picture = 0; picture < 20; picture += 1) {
			window.dispatchEvent(new Event("move-time"))
			await new Promise((resolve) => requestAnimationFrame(resolve))
		}
	})
}

// A fingerprint of the scene all around the island. With the time stopped, nothing but the cloud can
// change from one opening to the next.
async function openAndLookAround(page: Page) {
	await fixDate(page, "2026-06-21T23:30:00+02:00")
	await page.addInitScript(stopTime)
	await page.goto("/")
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
		timeout: SCENE_TIMEOUT_MS,
	})
	// While paused, the scene draws only the pictures of the view that turns: the test is faster.
	await page.getByRole("button", { name: "Pause animation" }).click()
	// Lower the view, to see more of the sky.
	await page.getByRole("button", { name: "Tilt view down" }).click()

	const sky = createHash("sha256")
	for (let side = 0; side < 3; side += 1) {
		// Three steps of 45°.
		await page
			.getByRole("button", { name: "Turn view right" })
			.click({ clickCount: 3 })
		await letTheViewMove(page)
		const picture = await page.screenshot({
			// The controls hide a part of the sky. "visibility" would let them fade out, and the picture would
			// catch them at a random moment.
			style: "button, [role=radiogroup] { display: none !important }",
		})
		sky.update(picture)
	}
	return sky.digest("hex")
}

test.describe("One cloud", () => {
	test.use({ timezoneId: "Europe/Paris", viewport: WIDE_SCREEN })
	// Each test opens the page twice, which takes long on a CI runner.
	test.slow()

	test("changes from one opening to the next (spec 003, AC4.2)", async ({
		page,
	}) => {
		const first = await openAndLookAround(page)
		const second = await openAndLookAround(page)

		expect(first).not.toBe(second)
	})

	// Without this one, a scene that changes for another reason would pass the test above.
	test("is the same at each opening when the random numbers are the same", async ({
		page,
	}) => {
		await fixRandom(page)
		const first = await openAndLookAround(page)
		const second = await openAndLookAround(page)

		expect(first).toBe(second)
	})
})
