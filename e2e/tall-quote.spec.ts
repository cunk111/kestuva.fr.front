import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"
import { fixRandom } from "./fix-random"
import { measureContrasts } from "./measure-contrast"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

const PHONE = { width: 390, height: 844 }

const LINES = ["NO MAN", "is an island", "— John Donne"] as const

async function openPaused(page: Page, now: string) {
	await fixDate(page, now)
	await fixRandom(page)
	await page.goto("/")
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
		timeout: SCENE_TIMEOUT_MS,
	})
	const pauseToggle = page.getByRole("button", { name: "Pause animation" })
	await pauseToggle.click()
	await expect(pauseToggle).toHaveAttribute("aria-pressed", "true")
}

async function boxOf(page: Page, line: string) {
	const box = await page.getByText(line).boundingBox({ timeout: 5_000 })
	if (box === null) {
		throw new Error(`The line "${line}" has no place on the page.`)
	}
	return box
}

// The box of a line of a paragraph is as wide as the paragraph: this is the width of its letters.
const widthOf = (page: Page, line: string) =>
	page.getByText(line).evaluate((element) => {
		const range = document.createRange()
		range.selectNodeContents(element)
		return range.getBoundingClientRect().width
	})

test.describe("Quote on a tall screen", () => {
	test.describe.configure({ timeout: 60_000 })
	test.use({ timezoneId: "Europe/Paris", viewport: PHONE })

	test("is whole on the screen, with two lines of the same width and a small signature (spec 005, AC1.1, AC1.2, AC3.1)", async ({
		page,
	}) => {
		await openPaused(page, "2026-06-21T14:00:00+02:00")

		for (const line of LINES) {
			await expect(page.getByText(line)).toBeVisible()
			const box = await boxOf(page, line)
			expect(box.x).toBeGreaterThanOrEqual(0)
			expect(box.y).toBeGreaterThanOrEqual(0)
			expect(box.x + box.width).toBeLessThanOrEqual(PHONE.width)
			// Above the island.
			expect(box.y + box.height).toBeLessThan(PHONE.height / 2)
		}
		const [first, second, signature] = await Promise.all(
			LINES.map((line) => widthOf(page, line)),
		)
		// Within 2 %, for the empty space on both sides of a letter.
		expect(Math.abs((first ?? 0) / (second ?? 1) - 1)).toBeLessThan(0.02)
		expect((signature ?? 0) / (first ?? 1)).toBeLessThan(0.5)
	})

	test("lets a drag that starts on it turn the view, and stays at its place (spec 005, AC1.5, AC3.1)", async ({
		page,
	}) => {
		await openPaused(page, "2026-06-21T23:30:00+02:00")
		const before = await boxOf(page, LINES[0])
		// At night, the stars move on the screen when the view turns.
		const stars = () =>
			page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 40 } })
		// The view may still glide for a moment after the pause.
		let sky = await stars()
		await expect
			.poll(async () => {
				const last = sky
				await page.waitForTimeout(500)
				sky = await stars()
				return sky.equals(last)
			})
			.toBe(true)

		await page.mouse.move(
			before.x + before.width / 2,
			before.y + before.height / 2,
		)
		await page.mouse.down()
		await page.mouse.move(before.x + 20, before.y + 20, { steps: 4 })
		await page.mouse.up()

		await expect.poll(async () => (await stars()).equals(sky)).toBe(false)
		expect(await boxOf(page, LINES[0])).toEqual(before)
	})

	test("goes away when the phone is turned on its side, and comes back, without a reload (spec 005, AC3.3)", async ({
		page,
	}) => {
		await openPaused(page, "2026-06-21T14:00:00+02:00")
		await expect(page.getByText(LINES[0])).toBeVisible()

		await page.setViewportSize({ width: PHONE.height, height: PHONE.width })
		await expect(page.getByText(LINES[0])).toHaveCount(0)

		await page.setViewportSize(PHONE)
		await expect(page.getByText(LINES[0])).toBeVisible()
	})
})

for (const { name, viewport } of [
	{ name: "a phone", viewport: PHONE },
	{ name: "a tablet", viewport: { width: 768, height: 1024 } },
]) {
	test.describe(`Contrast of the Quote on ${name}`, () => {
		test.describe.configure({ timeout: 60_000 })
		test.use({ timezoneId: "Europe/Paris", viewport })

		for (const { theme, now } of [
			{ theme: "Day", now: "2026-06-21T14:00:00+02:00" },
			{ theme: "Dusk", now: "2026-06-21T22:15:00+02:00" },
			{ theme: "Night", now: "2026-06-21T23:30:00+02:00" },
		]) {
			test(`is that of WCAG 2.2 AA in the starting view of the ${theme} (spec 005, AC1.4, AC4.2)`, async ({
				page,
			}) => {
				await openPaused(page, now)

				for (const [line, least] of [
					// Large text, then small text.
					[LINES[0], 3],
					[LINES[1], 3],
					[LINES[2], 4.5],
				] as const) {
					await expect(page.getByText(line)).toBeVisible()
					const contrasts = await measureContrasts(page.getByText(line))
					expect(contrasts.length).toBeGreaterThan(100)
					// All but the lowest 1 %: the pause does not stop the sea at the same moment each time, and
					// a glint may stand behind a few points of a letter.
					const low = contrasts[Math.floor(contrasts.length / 100)]
					expect(low, line).toBeGreaterThanOrEqual(least)
				}
			})
		}
	})
}
