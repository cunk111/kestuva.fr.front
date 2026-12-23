import { mkdir, writeFile } from "node:fs/promises"
import { type Browser, chromium, type Page } from "@playwright/test"
import { fixDate } from "../e2e/fix-date"
import { fixRandom } from "../e2e/fix-random"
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
	{ theme, timeZone, instant, seed }: FallbackCapture,
) {
	const context = await browser.newContext({
		viewport: { width: screen.width, height: screen.height },
		reducedMotion: "no-preference",
		timezoneId: timeZone,
	})
	const page = await context.newPage()
	await fixDate(page, instant)
	await fixRandom(page, seed)
	await page.goto(SITE)
	// Paused before its first picture, the scene stays at its starting view.
	await page.getByRole("button", { name: "Pause animation" }).click()
	await page.getByRole("img", { name: /island/i }).waitFor({ timeout: 120_000 })
	await page.waitForTimeout(TIME_TO_DRAW_MS)
	const png = await page.screenshot({
		// The controls are part of the page, not of the picture.
		style: "button, [role=radiogroup] { display: none !important; }",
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
