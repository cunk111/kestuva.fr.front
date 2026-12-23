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
const tiltView = (page: Page, way: "up" | "down") =>
	page.getByRole("button", { name: `Tilt view ${way}` })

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
		await tiltView(page, way).click()
	}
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
		await expect(tiltView(page, "up")).toHaveAttribute("aria-disabled", "true")
		await expect(tiltView(page, "down")).not.toHaveAttribute(
			"aria-disabled",
			"true",
		)

		await dragVertically(page, -200)
		await dragVertically(page, -200)
		await expect(tiltView(page, "down")).toHaveAttribute(
			"aria-disabled",
			"true",
		)
		await expect(tiltView(page, "up")).not.toHaveAttribute(
			"aria-disabled",
			"true",
		)
	})

	test("tilts with the keyboard, and a Tilt control that can go no further is aria-disabled and keeps the focus (AC4.2, AC4.3, AC4.4)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		await page.getByRole("button", { name: "Turn view right" }).focus()
		await page.keyboard.press("Tab")
		await expect(tiltView(page, "up")).toBeFocused()
		// From 19.5 degrees, seven steps of 10 reach 89.
		for (let step = 0; step < 7; step += 1) {
			await page.keyboard.press("Enter")
		}
		await expect(tiltView(page, "up")).toHaveAttribute("aria-disabled", "true")
		await expect(tiltView(page, "up")).toBeFocused()
		await expectToStop(page)
		const highest = await stars(page)
		expect(highest.equals(before)).toBe(false)

		await page.keyboard.press("Enter")
		await expectToStop(page)
		expect((await stars(page)).equals(highest)).toBe(true)

		await page.keyboard.press("Tab")
		await expect(tiltView(page, "down")).toBeFocused()
		for (let step = 0; step < 9; step += 1) {
			await page.keyboard.press("Space")
		}
		await expect(tiltView(page, "down")).toHaveAttribute(
			"aria-disabled",
			"true",
		)
		await expect(tiltView(page, "up")).not.toHaveAttribute(
			"aria-disabled",
			"true",
		)
	})

	test("tilts while paused, and everything on the island stays still (AC4.6)", async ({
		page,
	}) => {
		await openAtNight(page)
		await pause(page)
		const before = await stars(page)

		await tiltView(page, "up").click()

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
		await press(page, "down", 2)
		await expect(tiltView(page, "down")).toHaveAttribute(
			"aria-disabled",
			"true",
		)

		await page.reload()
		await expect(scene(page)).toBeVisible({ timeout: SCENE_TIMEOUT_MS })

		// From 19.5 degrees, one step down leaves 9.5, and the next one reaches 5.
		await press(page, "down", 1)
		await expect(tiltView(page, "down")).not.toHaveAttribute(
			"aria-disabled",
			"true",
		)
		await press(page, "down", 1)
		await expect(tiltView(page, "down")).toHaveAttribute(
			"aria-disabled",
			"true",
		)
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
		await pauseToggle(page).click()
		await expect(tiltView(page, "down")).toHaveAttribute(
			"aria-disabled",
			"true",
		)
	})

	test("keeps turning on its own after a tilt (AC4.9)", async ({ page }) => {
		await openAtNight(page)

		await tiltView(page, "up").click()
		await page.waitForTimeout(1_000)

		expect(await isMoving(page)).toBe(true)
	})

	test("has its Tilt controls after the Rotation controls, near the bottom, large enough to tap", async ({
		page,
	}) => {
		await openAtNight(page)

		const right = await page
			.getByRole("button", { name: "Turn view right" })
			.boundingBox()
		const up = await tiltView(page, "up").boundingBox()
		const down = await tiltView(page, "down").boundingBox()
		const viewport = page.viewportSize()
		if (right === null || up === null || down === null || viewport === null) {
			throw new Error("A control has no place on the page.")
		}
		expect(up.x).toBeGreaterThan(right.x + right.width)
		expect(down.x).toBeGreaterThan(up.x)
		expect(up.y).toBeGreaterThan(viewport.height * 0.8)
		for (const box of [up, down]) {
			expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24)
		}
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
		await expect(tiltView(page, "up")).toBeVisible()
	})
})
