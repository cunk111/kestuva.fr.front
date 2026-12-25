import { QUOTE_FONTS } from "./quote-font"
import { changeQuoteLook, flyAroundTheQuote, useQuoteLook } from "./quote-look"

const TOGGLES = [
	{ name: "isLowerCase", label: "Lowercase" },
	{ name: "facesCamera", label: "Face the camera" },
	{ name: "isHtml", label: "HTML overlay" },
	{ name: "hasRay", label: "Red ray to the sea" },
] as const

const SLIDERS = [
	{ name: "font", label: "Font", min: 0, max: QUOTE_FONTS.length - 1, step: 1 },
	{ name: "size", label: "Size", min: 50, max: 200, step: 5 },
	{
		name: "height",
		label: "No man height",
		min: 50,
		max: 200,
		step: 5,
	},
	{ name: "rise", label: "Move up", min: 0, max: 100, step: 1 },
	{ name: "distance", label: "Quote distance", min: 0, max: 170, step: 1 },
	{ name: "moveX", label: "Move x", min: -100, max: 100, step: 1 },
	{ name: "moveY", label: "Move y", min: -15, max: 30, step: 0.5 },
	{
		name: "seaplaneDistance",
		label: "Seaplane distance",
		min: 9,
		max: 28,
		step: 0.5,
	},
	{
		name: "seaplaneHeight",
		label: "Seaplane height",
		min: 5,
		max: 24,
		step: 0.5,
	},
] as const

// HTML text always faces the screen, and has no place in the scene.
const ONLY_IN_SCENE: readonly string[] = [
	"facesCamera",
	"hasRay",
	"distance",
	"moveX",
	"moveY",
]

// Throwaway trial: compares the looks of the quote without reloading the page.
export function QuotePanel() {
	const look = useQuoteLook()
	const values = {
		font: QUOTE_FONTS[look.font]?.label,
		size: `${look.size} %`,
		height: `${look.height} %`,
		rise: `${look.rise} %`,
		distance: `${look.distance}`,
		moveX: `${look.moveX}`,
		moveY: `${look.moveY}`,
		seaplaneDistance: `${look.seaplaneDistance}`,
		seaplaneHeight: `${look.seaplaneHeight}`,
	}
	return (
		<details
			open
			className="absolute bottom-32 left-4 z-10 max-h-[calc(100dvh-12rem)] w-56 overflow-y-auto rounded-xl bg-white p-1 text-slate-900 text-sm shadow-md lg:bottom-6 lg:max-h-[calc(100dvh-3rem)]"
		>
			<summary className="cursor-pointer rounded-lg px-3 py-1.5 hover:bg-slate-100">
				Quote
			</summary>
			<button
				type="button"
				onClick={flyAroundTheQuote}
				className="w-full cursor-pointer rounded-lg bg-slate-100 px-3 py-1.5 text-left font-medium hover:bg-slate-200"
			>
				Fly around the quote
			</button>
			{TOGGLES.map(({ name, label }) => (
				<label
					key={name}
					className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-slate-100 has-disabled:cursor-default has-disabled:text-slate-400"
				>
					<input
						type="checkbox"
						disabled={ONLY_IN_SCENE.includes(name) && look.isHtml}
						checked={look[name]}
						onChange={(event) =>
							changeQuoteLook({ [name]: event.target.checked })
						}
					/>
					{label}
				</label>
			))}
			{SLIDERS.map(({ name, label, min, max, step }) => (
				<label
					key={name}
					className="block px-3 py-1.5 has-disabled:text-slate-400"
				>
					{label}: {values[name]}
					<input
						type="range"
						className="block w-full cursor-pointer"
						// The text in the scene is already against the top of the screen.
						disabled={
							look.isHtml ? ONLY_IN_SCENE.includes(name) : name === "rise"
						}
						min={min}
						max={max}
						step={step}
						value={look[name]}
						aria-valuetext={values[name]}
						onChange={(event) =>
							changeQuoteLook({ [name]: event.target.valueAsNumber })
						}
					/>
				</label>
			))}
		</details>
	)
}
