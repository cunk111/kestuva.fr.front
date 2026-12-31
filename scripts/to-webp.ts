import type { Page } from "@playwright/test"

// The browser itself turns the screenshot into WebP, so no image library is needed.
export async function toWebP(page: Page, png: Buffer, quality: number) {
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
		{ source: `data:image/png;base64,${png.toString("base64")}`, quality },
	)
	return Buffer.from(dataUrl.replace(/^data:image\/webp;base64,/, ""), "base64")
}
