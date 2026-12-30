import { expect, type Page, test } from "@playwright/test"
import { playPictures, stopTime } from "./step-time"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

// Few pictures make a whole trip: without a GPU, each one is slow.
const STEP_MS = 500

const title = (page: Page) => page.getByRole("heading", { level: 1 })
const menuButton = (page: Page) =>
	page.getByRole("button", { name: "Menu", exact: true })
const pauseToggle = (page: Page) =>
	page.getByRole("button", { name: "Pause animation" })
const signIn = (page: Page) => page.locator("[data-phase]")

// How far the view is: 0 is the whole island, 1 the island in the Porthole.
const progress = (page: Page) =>
	signIn(page).evaluate((screen) =>
		Number(getComputedStyle(screen).getPropertyValue("--journey")),
	)

async function open(page: Page) {
	await page.goto("/")
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
		timeout: SCENE_TIMEOUT_MS,
	})
}

async function chooseSignIn(page: Page) {
	await menuButton(page).click()
	await page.getByRole("menuitem", { name: "Sign in" }).click()
}

// With stopTime, the view moves only here. Otherwise a slow computer can miss the middle of the trip.
async function goToMiddle(page: Page) {
	await expect(signIn(page)).toHaveAttribute("data-phase", "opening")
	await expect
		.poll(
			async () => {
				await playPictures(page, 1)
				return progress(page)
			},
			{ timeout: SCENE_TIMEOUT_MS },
		)
		.toBeGreaterThan(0.2)
	expect(await progress(page)).toBeLessThan(1)
}

// Longer than the longest trip, which takes 3.5 seconds (AC2.1).
const finishTrip = (page: Page) => playPictures(page, 9)

async function expectIsland(page: Page) {
	await expect(page).toHaveURL("/")
	await expect(signIn(page)).toHaveCount(0)
	await expect(page.getByRole("radiogroup")).toBeVisible()
	await expect(menuButton(page)).toBeFocused()
}

test.describe("Trip to the Porthole", () => {
	// Few pixels: without a GPU, a large scene moves too slowly to be seen on its way.
	test.use({ viewport: { width: 640, height: 400 } })

	test("fills the ring, then gives the form and the focus (AC2.1, AC2.2, AC2.5, AC5.2)", async ({
		page,
	}) => {
		await stopTime(page, STEP_MS)
		await open(page)
		await chooseSignIn(page)

		await goToMiddle(page)
		// Nothing to use before the view has stopped.
		await expect(page.locator("[inert]", { has: title(page) })).toHaveCount(1)
		await expect(menuButton(page)).toHaveCount(0)
		await expect(page.getByRole("radiogroup")).toHaveCount(0)
		await expect(pauseToggle(page)).toHaveCount(0)

		await finishTrip(page)
		await expect(signIn(page)).toHaveAttribute("data-phase", "open")
		expect(await progress(page)).toBe(1)
		await expect(title(page)).toBeFocused()
	})

	test("also happens while the scene is paused, which it stays (AC4.2)", async ({
		page,
	}) => {
		await open(page)
		await page.getByRole("radio", { name: "Night" }).click()
		await pauseToggle(page).click()

		await chooseSignIn(page)
		await expect(title(page)).toBeFocused()
		await page.keyboard.press("Escape")

		await expectIsland(page)
		await expect(pauseToggle(page)).toHaveAttribute("aria-pressed", "true")
		await expect(page.getByRole("radio", { name: "Night" })).toBeChecked()
	})

	for (const { way, leave } of [
		{
			way: "the close button",
			leave: (page: Page) =>
				page.getByRole("button", { name: "Back to the island" }).click(),
		},
		{
			// Twice: a second press must not leave the site.
			way: "Escape",
			leave: async (page: Page) => {
				await page.keyboard.press("Escape")
				await page.keyboard.press("Escape")
			},
		},
		{
			way: "the Back button of the browser",
			leave: async (page: Page) => {
				await page.goBack()
			},
		},
	]) {
		test(`comes back with ${way}, from its end or its middle (AC4.1, AC4.3, AC5.2)`, async ({
			page,
		}) => {
			await stopTime(page, STEP_MS)
			await open(page)

			await chooseSignIn(page)
			await goToMiddle(page)
			await leave(page)
			await expect(signIn(page)).toHaveAttribute("data-phase", "closing")
			await finishTrip(page)
			await expectIsland(page)

			await chooseSignIn(page)
			await expect(signIn(page)).toHaveAttribute("data-phase", "opening")
			await finishTrip(page)
			await expect(title(page)).toBeFocused()
			await leave(page)
			await expect(signIn(page)).toHaveAttribute("data-phase", "closing")
			await finishTrip(page)
			await expectIsland(page)
		})
	}
})
