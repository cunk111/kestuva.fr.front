import { expect, type Page, test } from "@playwright/test"
import { WIDE_SCREEN_COLORS } from "../src/features/landing/quote/quote-words"
import { fixDate } from "./fix-date"
import { fixRandom } from "./fix-random"
import { contrastsIn } from "./measure-contrast"
import { playPictures, STEP_SECONDS, stopTime } from "./step-time"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

declare global {
	interface Window {
		// The colour the letters of the Quote are drawn in, or "none". Their halo does not change.
		lettersOfQuote?: string
	}
}

// The words are a picture drawn in a 2D canvas, so their colour cannot be changed from the page. This
// replaces it as they are drawn. A halo is drawn with a shadow, and the letters without one.
function chooseLetters() {
	const { prototype } = CanvasRenderingContext2D
	const { fillText, strokeText } = prototype
	const isLetter = (context: CanvasRenderingContext2D) =>
		window.lettersOfQuote !== undefined &&
		context.shadowColor === "rgba(0, 0, 0, 0)"
	prototype.fillText = function (...text) {
		if (isLetter(this)) {
			if (window.lettersOfQuote === "none") {
				return
			}
			this.fillStyle = window.lettersOfQuote ?? ""
		}
		fillText.apply(this, text)
	}
	prototype.strokeText = function (...text) {
		if (isLetter(this)) {
			if (window.lettersOfQuote === "none") {
				return
			}
			this.strokeStyle = window.lettersOfQuote ?? ""
		}
		strokeText.apply(this, text)
	}
}

async function openPaused(page: Page, now: string) {
	await fixDate(page, now)
	await fixRandom(page)
	// The scene stays at its first moment, so that only the letters change.
	await stopTime(page)
	await page.addInitScript(chooseLetters)
	await page.goto("/")
	await page.getByRole("button", { name: "Pause animation" }).click()
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
		timeout: SCENE_TIMEOUT_MS,
	})
}

// The words are drawn again when the Theme changes: this goes to another one and back.
async function shootWith(page: Page, letters: string, theme: string) {
	await page.evaluate((value) => {
		window.lettersOfQuote = value
	}, letters)
	for (const name of [theme === "Day" ? "Night" : "Day", theme]) {
		await page.getByRole("radio", { name }).click()
		await expect(page.getByRole("radio", { name })).toBeChecked()
		await page.evaluate(
			() =>
				new Promise((resolve) =>
					requestAnimationFrame(() => requestAnimationFrame(resolve)),
				),
		)
	}
	// Above the toggles and beside the Menu, whose colours fade when the Theme changes.
	return page.screenshot({ clip: { x: 0, y: 0, width: 860, height: 420 } })
}

// By Day, nothing else is red in the sky or on the sea.
const countRed = (page: Page, shot: string) =>
	page.evaluate(async (source) => {
		const picture = new Image()
		picture.src = `data:image/png;base64,${source}`
		await picture.decode()
		const canvas = document.createElement("canvas")
		canvas.width = picture.width
		canvas.height = picture.height
		const context = canvas.getContext("2d")
		if (context === null) {
			throw new Error("The test needs a 2D canvas.")
		}
		context.drawImage(picture, 0, 0)
		const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
		let red = 0
		for (let index = 0; index < data.length; index += 4) {
			const [r = 0, g = 0, b = 0] = data.subarray(index, index + 3)
			red += r > 2 * g && r > 2 * b ? 1 : 0
		}
		return red
	}, shot)

test.describe("Quote on a wide screen", () => {
	test.describe.configure({ timeout: 90_000 })
	test.use({
		timezoneId: "Europe/Paris",
		viewport: { width: 960, height: 540 },
	})

	for (const { theme, now } of [
		{ theme: "Day", now: "2026-06-21T14:00:00+02:00" },
		{ theme: "Dusk", now: "2026-06-21T22:15:00+02:00" },
		{ theme: "Night", now: "2026-06-21T23:30:00+02:00" },
	] as const) {
		test(`has the contrast of WCAG 2.2 AA in the starting view of the ${theme} (spec 005, AC1.1, AC1.4, AC4.2)`, async ({
			page,
		}) => {
			await openPaused(page, now)
			const shots = {
				black: (await shootWith(page, "#000", theme)).toString("base64"),
				white: (await shootWith(page, "#fff", theme)).toString("base64"),
				behind: (await shootWith(page, "none", theme)).toString("base64"),
			}

			const { words, signature } = WIDE_SCREEN_COLORS[theme]
			for (const { line, color, part, least } of [
				// Large text, then small text. The parts end between two lines.
				{
					line: "NO MAN",
					color: words,
					part: { from: 0, to: 0.4 },
					least: 3,
				},
				{
					line: "is an island",
					color: words,
					part: { from: 0.4, to: 0.83 },
					least: 3,
				},
				{
					line: "— John Donne",
					color: signature,
					part: { from: 0.83, to: 1 },
					least: 4.5,
				},
			]) {
				const contrasts = await contrastsIn(page, shots, color, part)
				expect(contrasts.length, line).toBeGreaterThan(50)
				// All but the lowest 1 %, as on a tall screen: a glint may stand behind a few points.
				const low = contrasts[Math.floor(contrasts.length / 100)]
				expect(low, line).toBeGreaterThanOrEqual(least)
			}
		})
	}

	test("is an object of the scene, which is not seen from behind (spec 005, AC2.2, AC2.4)", async ({
		page,
	}) => {
		await openPaused(page, "2026-06-21T23:30:00+02:00")
		const isShown = async () => {
			const black = await shootWith(page, "#000", "Night")
			return !black.equals(await shootWith(page, "#fff", "Night"))
		}
		const press = async (key: string, times: number) => {
			// On the Theme toggle, the arrow keys choose a Theme.
			await page.evaluate(() => {
				if (document.activeElement instanceof HTMLElement) {
					document.activeElement.blur()
				}
			})
			for (let time = 0; time < times; time += 1) {
				await page.keyboard.press(key)
			}
			// Enough for the view to get there.
			await playPictures(page, 30)
		}

		// From higher up, so that the volcano never hides the words.
		await press("ArrowUp", 3)
		expect(await isShown()).toBe(true)

		// Half a turn, in steps of an eighth.
		await press("ArrowRight", 4)
		expect(await isShown()).toBe(false)

		await press("ArrowLeft", 4)
		expect(await isShown()).toBe(true)
	})

	test("has the seaplane behind it by Day, also after the phone was held upright (spec 005, AC2.1, AC3.3)", async ({
		page,
	}) => {
		await openPaused(page, "2026-06-21T14:00:00+02:00")
		const pauseToggle = page.getByRole("button", { name: "Pause animation" })
		await pauseToggle.click()
		await playPictures(page, 5 / STEP_SECONDS)
		await pauseToggle.click()
		await playPictures(page, 2)

		// Between the edges of the words in the starting view.
		const words = { x: 320, y: 85, width: 180, height: 85 }
		const shoot = async () =>
			(await page.screenshot({ clip: words })).toString("base64")
		const before = await shoot()
		expect(await countRed(page, before)).toBeGreaterThan(50)

		await page.setViewportSize({ width: 540, height: 960 })
		await playPictures(page, 2)
		await page.setViewportSize({ width: 960, height: 540 })
		await playPictures(page, 2)
		expect(await countRed(page, await shoot())).toBeGreaterThan(50)
	})
})
