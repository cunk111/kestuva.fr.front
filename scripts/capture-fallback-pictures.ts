import { mkdir, writeFile } from "node:fs/promises"
import { type Browser, chromium, type Page } from "@playwright/test"
import { fixDate } from "../e2e/fix-date"
import { fixRandom } from "../e2e/fix-random"
import { seenHintState } from "../e2e/seen-hint-state"
import { playPictures, STEP_SECONDS, stopTime } from "../e2e/step-time"
import { FALLBACK_CAPTURES, type FallbackCapture } from "./fallback-captures"

// Takes the Fallback pictures from the real Graphic Scene (D6). Run it again whenever the look of
// the scene changes:
//   bun run build && bun run start
//   bun run capture:fallback-pictures

const SITE = process.argv[2] ?? "http://localhost:3000"
const FOLDER = "public/fallback"
const SCREENS = [
	{ suffix: "", width: 2560, height: 1440 },
	{ suffix: "-portrait", width: 1080, height: 2340 },
]
const QUALITY = 0.8
// Drawing without a graphics card takes a few seconds at these sizes.
const TIME_TO_DRAW_MS = 4_000

// The scene plays in a window this many times smaller, or each picture would take seconds.
const SHRINK = 4
// Enough pictures for a step of the view to end.
const END_OF_TURN = 20

const press = (page: Page, name: string) =>
	page.getByRole("button", { name }).click()

// Lets a paused scene play for a while, then pauses it again. A turn there and back ends the slow
// turn of the view, which stays where it started. The time is stopped, so each picture moves the
// scene by exactly one step, however slowly it is drawn.
async function play(page: Page, seconds: number) {
	await page.keyboard.press("ArrowLeft")
	await playPictures(page, END_OF_TURN)
	await page.keyboard.press("ArrowRight")
	await playPictures(page, END_OF_TURN)
	await press(page, "Pause animation")
	await playPictures(page, Math.round(seconds / STEP_SECONDS))
	await press(page, "Pause animation")
}

// The browser itself turns the screenshot into WebP, so no image library is needed.
async function toWebP(page: Page, png: Buffer) {
	const dataUrl = await page.evaluate(
		async ({ source, quality }) => {
			const image = new Image()
			image.src = source
			await image.decode()
			const canvas = document.createElement("canvas")
			canvas.width = image.width
			canvas.height = image.height
			canvas.getContext("2d")?.drawImage(image, 0, 0)
			return canvas.toDataURL("image/webp", quality)
		},
		{
			source: `data:image/png;base64,${png.toString("base64")}`,
			quality: QUALITY,
		},
	)
	return Buffer.from(dataUrl.replace(/^data:image\/webp;base64,/, ""), "base64")
}

// The page opens at the moment of the capture, so that its Theme, its sky and its starting view
// are those of that moment, as a Visitor in Paris would see them (plan 002, D15).
async function capture(
	browser: Browser,
	screen: (typeof SCREENS)[number],
	{ theme, timeZone, instant, seed, sceneSeconds }: FallbackCapture,
) {
	const viewport = { width: screen.width, height: screen.height }
	const isPlayed = sceneSeconds > 0
	const context = await browser.newContext({
		viewport: isPlayed
			? { width: screen.width / SHRINK, height: screen.height / SHRINK }
			: viewport,
		reducedMotion: "no-preference",
		timezoneId: timeZone,
		// The hint of the first visit is not a part of the picture.
		storageState: seenHintState(SITE),
	})
	const page = await context.newPage()
	await fixDate(page, instant)
	await fixRandom(page, seed)
	if (isPlayed) {
		await stopTime(page)
	}
	await page.goto(SITE)
	// Paused before its first picture, the scene stays at its starting view.
	await press(page, "Pause animation")
	await page.getByRole("img", { name: /island/i }).waitFor({ timeout: 120_000 })
	if (isPlayed) {
		await play(page, sceneSeconds)
		await page.setViewportSize(viewport)
	}
	await page.waitForTimeout(TIME_TO_DRAW_MS)
	const png = await page.screenshot({
		// The controls are part of the page, not of the picture. So is the Quote of a tall screen, which
		// the page writes over the picture too (plan 005, D11).
		style:
			"button, [role=radiogroup], [role=img] p { display: none !important; }",
	})
	const webp = await toWebP(await context.newPage(), png)
	const file = `${FOLDER}/${theme.toLowerCase()}${screen.suffix}.webp`
	await writeFile(file, webp)
	console.log(`${file}: ${Math.round(webp.length / 1024)} kB`)
	await context.close()
}

await mkdir(FOLDER, { recursive: true })
const browser = await chromium.launch({
	args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
})
for (const screen of SCREENS) {
	for (const each of FALLBACK_CAPTURES) {
		await capture(browser, screen, each)
	}
}
await browser.close()
