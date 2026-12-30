import type { Locator, Page } from "@playwright/test"

// Screenshots of the same place, in base64: with black letters, with white ones, and with none, but
// with their halo.
type Shots = { black: string; white: string; behind: string }
// Which part of the height of the text to measure, from 0 at its top to 1 at its bottom.
type Part = { from: number; to: number }
// Which part of the screenshots to measure. All of it when there is none.
type Clip = { x: number; y: number; width: number; height: number }

const WHOLE: Part = { from: 0, to: 1 }

// Runs in the page, which can decode a picture without a dependency.
async function compare({
	black,
	white,
	behind,
	color,
	from,
	to,
	clip,
}: Shots & Part & { color: string; clip?: Clip }) {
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
		const left = Math.floor(clip?.x ?? 0)
		const top = Math.floor(clip?.y ?? 0)
		canvas.width =
			clip === undefined ? picture.width : Math.ceil(clip.x + clip.width) - left
		canvas.height =
			clip === undefined
				? picture.height
				: Math.ceil(clip.y + clip.height) - top
		context.drawImage(picture, -left, -top)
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

	// Where white letters and black ones differ, there is a letter.
	const ink: number[] = []
	for (let pixel = 0; pixel < scene.length / 4; pixel += 1) {
		if ((onWhite[pixel * 4] ?? 0) - (onBlack[pixel * 4] ?? 0) > 255 / 4) {
			ink.push(pixel)
		}
	}
	// The pixels go row after row.
	const rowOf = (pixel: number) => Math.floor(pixel / canvas.width)
	const top = rowOf(ink[0] ?? 0)
	const height = rowOf(ink[ink.length - 1] ?? 0) - top + 1
	return ink
		.filter((pixel) => {
			const share = (rowOf(pixel) - top) / height
			return share >= from && share < to
		})
		.map((pixel) => {
			const sea = luminance(scene, pixel)
			return (Math.max(letters, sea) + 0.05) / (Math.min(letters, sea) + 0.05)
		})
		.sort((one, other) => one - other)
}

// The contrast, as WCAG defines it, between a line of text and each point of the scene behind its
// letters, with its halo, from the lowest to the highest. axe cannot do it: it does not see what a
// canvas draws. The scene must be paused.
export const contrastsIn = (
	page: Page,
	shots: Shots,
	color: string,
	part: Part = WHOLE,
) => page.evaluate(compare, { ...shots, color, ...part })

// The same for a line of text of the page.
export async function measureContrasts(line: Locator) {
	const [contrasts = []] = await measureAllContrasts([line])
	return contrasts
}

// The same for many lines. Those that are on the screen together share their screenshots, which take most
// of the time without a GPU.
export async function measureAllContrasts(lines: readonly Locator[]) {
	const measured = new Map<Locator, number[]>()
	for (const line of lines) {
		if (measured.has(line)) {
			continue
		}
		await line.scrollIntoViewIfNeeded()
		const together = [line]
		for (const other of lines) {
			if (other !== line && !measured.has(other) && (await isOnScreen(other))) {
				together.push(other)
			}
		}
		for (const [index, contrasts] of (
			await measureOnScreen(together)
		).entries()) {
			measured.set(together[index] ?? line, contrasts)
		}
	}
	return lines.map((line) => measured.get(line) ?? [])
}

const isOnScreen = (line: Locator) =>
	line.evaluate((element) => {
		const { top, bottom, left, right } = element.getBoundingClientRect()
		// Something else may be over it, such as the edge of a form that scrolls.
		const isInFront = [top + 1, bottom - 1].every((y) =>
			element.contains(document.elementFromPoint((left + right) / 2, y)),
		)
		return isInFront && left >= 0 && right <= window.innerWidth
	})

async function measureOnScreen(lines: readonly Locator[]) {
	const [first] = lines
	if (first === undefined) {
		return []
	}
	const page = first.page()
	const styles = await Promise.all(
		lines.map(async (line) => ({
			line,
			color: await line.evaluate((element) => getComputedStyle(element).color),
			ownColor: await line.evaluate((element) => element.style.color),
			clip: await line.boundingBox(),
		})),
	)
	const shoot = async (letters: string) => {
		for (const { line } of styles) {
			await line.evaluate((element, value) => {
				element.style.color = value
			}, letters)
		}
		// Until the new colour has been drawn once. Without a GPU, Chromium can otherwise take the screenshot
		// before the glass of a button is there again.
		await page.evaluate(async () => {
			for (let picture = 0; picture < 2; picture += 1) {
				await new Promise(requestAnimationFrame)
			}
		})
		return (await page.screenshot()).toString("base64")
	}
	const shots = {
		black: await shoot("#000"),
		white: await shoot("#fff"),
		behind: await shoot("transparent"),
	}
	const contrasts: number[][] = []
	for (const { line, color, ownColor, clip } of styles) {
		if (clip === null) {
			throw new Error("The line of text has no place on the page.")
		}
		await line.evaluate((element, value) => {
			element.style.color = value
		}, ownColor)
		contrasts.push(
			await page.evaluate(compare, { ...shots, color, ...WHOLE, clip }),
		)
	}
	return contrasts
}
