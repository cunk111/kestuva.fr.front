import { execFileSync } from "node:child_process"
import { mkdir, writeFile } from "node:fs/promises"
import { chromium } from "@playwright/test"
import { OBJECT_IDS } from "../src/features/shop/objects/object-ids"
import { toWebP } from "./to-webp"

// Takes the still picture of each Product from its object (plan 010, D19). Run it again whenever an object
// changes, or a new one arrives. It needs neither the site nor the back:
//   bun run capture:product-pictures

const FOLDER = "public/objects"
// Sharp in the Porthole of the page of a Product, the largest place it is shown in.
const SIZE = 400
const SCALE = 2
const QUALITY = 0.9

const code = execFileSync(
	"bun",
	["build", "scripts/product-picture-page.tsx", "--target=browser", "--minify"],
	{ encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
)

await mkdir(FOLDER, { recursive: true })
const browser = await chromium.launch({
	args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
})
for (const id of OBJECT_IDS) {
	const page = await browser.newPage({
		viewport: { width: SIZE, height: SIZE },
		deviceScaleFactor: SCALE,
	})
	await page.setContent(
		`<body style="margin: 0"><div data-object="${id}" style="height: 100vh"></div>`,
	)
	await page.addScriptTag({ content: code, type: "module" })
	await page.locator("[data-drawn]").waitFor()
	const png = await page.screenshot({ omitBackground: true })
	const webp = await toWebP(page, png, QUALITY)
	const file = `${FOLDER}/${id}.webp`
	await writeFile(file, webp)
	console.log(`${file}: ${Math.round(webp.length / 1024)} kB`)
	await page.close()
}
await browser.close()
