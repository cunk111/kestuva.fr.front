import type { Locator } from "@playwright/test"

type Shots = { black: string; white: string; behind: string }

// Runs in the page, which can decode a picture without a dependency.
async function compare({
	black,
	white,
	behind,
	color,
}: Shots & { color: string }) {
	const context = document
		.createElement("canvas")
		.getContext("2d", { willReadFrequently: true })
	if (context === null) {
		throw new Error("The test needs a 2D canvas.")
	}
	const { canvas } = context
	const pixelsOf = async (shot: string) => {
		const picture = new Image()
		picture.src = `data:image/png;base64,${shot}`
		await picture.decode()
		canvas.width = picture.width
		canvas.height = picture.height
		context.drawImage(picture, 0, 0)
		return context.getImageData(0, 0, canvas.width, canvas.height).data
	}
	const luminance = (data: Uint8ClampedArray, pixel: number) =>
		[0.2126, 0.7152, 0.0722].reduce((sum, share, channel) => {
			const value = (data[pixel * 4 + channel] ?? 0) / 255
			return (
				sum +
				share *
					(value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
			)
		}, 0)

	context.fillStyle = color
	context.fillRect(0, 0, 1, 1)
	const letters = luminance(context.getImageData(0, 0, 1, 1).data, 0)
	const onBlack = await pixelsOf(black)
	const onWhite = await pixelsOf(white)
	const scene = await pixelsOf(behind)

	const ratios: number[] = []
	for (let pixel = 0; pixel < scene.length / 4; pixel += 1) {
		// Where white letters and black ones differ, there is a letter.
		const ink = (onWhite[pixel * 4] ?? 0) - (onBlack[pixel * 4] ?? 0)
		if (ink > 255 / 4) {
			const sea = luminance(scene, pixel)
			ratios.push(
				(Math.max(letters, sea) + 0.05) / (Math.min(letters, sea) + 0.05),
			)
		}
	}
	return ratios.sort((one, other) => one - other)
}

// The contrast, as WCAG defines it, between a line of text and each point of the scene behind its
// letters, with its halo, from the lowest to the highest. axe cannot do it: it does not see what a
// canvas draws. The scene must be paused.
export async function measureContrasts(line: Locator) {
	const page = line.page()
	const color = await line.evaluate(
		(element) => getComputedStyle(element).color,
	)
	const clip = await line.boundingBox()
	if (clip === null) {
		throw new Error("The line of text has no place on the page.")
	}
	const shoot = async (letters: string) => {
		await line.evaluate((element, value) => {
			element.style.color = value
		}, letters)
		return (await page.screenshot({ clip })).toString("base64")
	}
	const shots = {
		black: await shoot("#000"),
		white: await shoot("#fff"),
		behind: await shoot("transparent"),
	}
	await line.evaluate((element, value) => {
		element.style.color = value
	}, color)
	return page.evaluate(compare, { ...shots, color })
}
