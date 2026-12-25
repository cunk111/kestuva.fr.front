import { expect, type Page, test } from "@playwright/test"
import { fixDate } from "./fix-date"
import { fixRandom } from "./fix-random"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

// Software WebGL draws a small picture more than twice as fast as a full screen.
const SMALL_SCREEN = { width: 640, height: 400 }

const scene = (page: Page) => page.getByRole("img", { name: /island/i })
const pauseToggle = (page: Page) =>
	page.getByRole("button", { name: "Pause animation" })

// At night the sky is full of stars. They never move, so when they do on the screen, the view has
// turned or tilted.
async function openAtNight(page: Page) {
	await fixDate(page, "2026-06-21T23:30:00+02:00")
	await fixRandom(page)
	await page.goto("/")
	await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })
}

const stars = (page: Page) =>
	page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 40 } })

async function isMoving(page: Page) {
	const before = await stars(page)
	await page.waitForTimeout(1_000)
	return !before.equals(await stars(page))
}

// A slow CI runner still shows for a moment the pictures drawn earlier.
async function expectToStop(page: Page) {
	await expect.poll(() => isMoving(page), { timeout: 10_000 }).toBe(false)
}

async function pause(page: Page) {
	await pauseToggle(page).click()
	await expect(pauseToggle(page)).toHaveAttribute("aria-pressed", "true")
	await expectToStop(page)
}

async function dragVertically(page: Page, pixels: number) {
	const from = pixels > 0 ? 100 : 300
	await page.mouse.move(320, from)
	await page.mouse.down()
	await page.mouse.move(320, from + pixels, { steps: 4 })
	await page.mouse.up()
}

async function press(page: Page, way: "up" | "down", times: number) {
	for (let time = 0; time < times; time += 1) {
		await page.keyboard.press(way === "up" ? "ArrowUp" : "ArrowDown")
	}
}

// At a limit, one more step that way changes nothing.
async function expectLimit(page: Page, way: "up" | "down") {
	await expectToStop(page)
	const before = await stars(page)
	await press(page, way, 1)
	await expectToStop(page)
	expect((await stars(page)).equals(before)).toBe(true)
}

test.describe("Tilting the view", () => {
	test.use({ timezoneId: "Europe/Paris", viewport: SMALL_SCREEN })

	test("tilts with a mouse drag, down to raise the view and up to lower it, as far as each limit (AC4.1, AC4.2)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		await dragVertically(page, 40)
		await expectToStop(page)
		expect((await stars(page)).equals(before)).toBe(false)

		await dragVertically(page, 200)
		await dragVertically(page, 200)
		await expectLimit(page, "up")
		const highest = await stars(page)

		await dragVertically(page, -200)
		await dragVertically(page, -200)
		await expectLimit(page, "down")
		expect((await stars(page)).equals(highest)).toBe(false)
	})

	test("tilts with the up and down arrow keys, as far as each limit (AC4.2, AC4.3)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		// From 19.5 degrees, seven steps of 10 reach 89.
		await press(page, "up", 7)
		await expectLimit(page, "up")
		const highest = await stars(page)
		expect(highest.equals(before)).toBe(false)

		await press(page, "down", 9)
		await expectLimit(page, "down")
		expect((await stars(page)).equals(highest)).toBe(false)
	})

	test("tilts while paused, and everything on the island stays still (AC4.6)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		await press(page, "up", 1)

		await expectToStop(page)
		expect((await stars(page)).equals(before)).toBe(false)
		const screen = await page.screenshot()
		await page.waitForTimeout(1_000)
		expect((await page.screenshot()).equals(screen)).toBe(true)
	})

	test("is back to its starting height after a reload (AC4.7)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		await press(page, "down", 2)
		await expectLimit(page, "down")

		await page.reload()
		await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })
		await pause(page)

		// From 19.5 degrees, one step down leaves 9.5, so the next one still tilts the view.
		await press(page, "down", 1)
		await expectToStop(page)
		const above = await stars(page)
		await press(page, "down", 1)
		await expectToStop(page)
		expect((await stars(page)).equals(above)).toBe(false)
	})

	test("keeps its height when the Theme toggle or the Pause toggle is used (AC4.8)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		await press(page, "down", 2)
		await expectToStop(page)
		const lowest = await stars(page)

		await page.getByRole("radio", { name: "Day" }).click()
		await page.getByRole("radio", { name: "Night" }).click()
		await expect.poll(async () => (await stars(page)).equals(lowest)).toBe(true)

		await pauseToggle(page).click()
		await pause(page)
		await expectLimit(page, "down")
	})

	test("keeps turning on its own after a tilt (AC4.9)", async ({ page }) => {
		await openAtNight(page)

		await press(page, "up", 1)
		await page.waitForTimeout(1_000)

		expect(await isMoving(page)).toBe(true)
	})
})

test.describe("Tilting the view with a finger", () => {
	test.use({
		timezoneId: "Europe/Paris",
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true,
	})

	test("does not tilt with a vertical swipe, which stays with the page (AC4.5)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		const client = await page.context().newCDPSession(page)
		const at = (down: number) => [{ x: 150, y: 300 + down }]
		await client.send("Input.dispatchTouchEvent", {
			type: "touchStart",
			touchPoints: at(0),
		})
		for (const down of [75, 150, 225, 300]) {
			await client.send("Input.dispatchTouchEvent", {
				type: "touchMove",
				touchPoints: at(down),
			})
		}
		await client.send("Input.dispatchTouchEvent", {
			type: "touchEnd",
			touchPoints: [],
		})

		await expectToStop(page)
		expect((await stars(page)).equals(before)).toBe(true)
	})

	test("turns and tilts with a tap near an edge, there and back, but not in the middle (WCAG 2.5.7)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		await page.touchscreen.tap(195, 420)
		await expectToStop(page)
		expect((await stars(page)).equals(before)).toBe(true)

		for (const { there, back } of [
			{ there: { x: 375, y: 420 }, back: { x: 15, y: 420 } },
			{ there: { x: 195, y: 80 }, back: { x: 195, y: 740 } },
		]) {
			await page.touchscreen.tap(there.x, there.y)
			await expectToStop(page)
			expect((await stars(page)).equals(before)).toBe(false)
			await page.touchscreen.tap(back.x, back.y)
			await expect
				.poll(async () => (await stars(page)).equals(before))
				.toBe(true)
		}
	})

	test("does not move when a tap closes the menu", async ({ page }) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		await page.getByRole("button", { name: "Menu" }).tap()
		await expect(page.getByRole("menu")).toBeVisible()
		await page.touchscreen.tap(15, 420)
		await expect(page.getByRole("menu")).toBeHidden()

		await expectToStop(page)
		expect((await stars(page)).equals(before)).toBe(true)
	})
})
