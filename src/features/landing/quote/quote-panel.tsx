import { useEffect } from "react"
import { QUOTE_WRITING, type QuoteWriting } from "./quote-font"
import { type QuoteSettings, quoteSettings } from "./quote-settings"
import { measureWriting, TRIAL_FONTS } from "./trial-writing"

const BOXES = [
	{ name: "isLowerCase", label: "Lowercase" },
	{ name: "facesCamera", label: "Face the camera" },
	{ name: "isHtml", label: "HTML overlay" },
	{ name: "hasRay", label: "Red ray to the sea" },
] as const

const SLIDERS = [
	{ name: "font", label: "Font", min: 0, max: TRIAL_FONTS.length - 1, step: 1 },
	{ name: "size", label: "Size", min: 50, max: 200, step: 5 },
	{ name: "stretch", label: "No man height", min: 50, max: 200, step: 5 },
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

const IN_PERCENT: readonly string[] = ["size", "stretch", "rise"]
// Text of the page always faces the screen, and has no place in the scene.
const ONLY_IN_SCENE: readonly string[] = [
	"facesCamera",
	"hasRay",
	"distance",
	"moveX",
	"moveY",
]
const ONLY_AS_TEXT: readonly string[] = ["rise"]

// The words over the middle of the island, and the seaplane at their height, which is about that of
// the camera: it passes behind them, and half a turn later before them, at the same height on the
// screen. The camera of a tall screen is higher.
const flyAround = (isTallScreen: boolean): Partial<QuoteSettings> => ({
	isHtml: false,
	facesCamera: true,
	distance: 0,
	moveX: 0,
	moveY: 0,
	seaplaneDistance: 12,
	seaplaneHeight: isTallScreen ? 21.5 : 11.2,
})

// The panel of the trial of PR 46, to try the Quote and the circle of the seaplane by Day, in
// development only (plan 005, D5). Its values are those of quote-settings.ts, to be copied there once
// chosen.
export function QuotePanel({
	settings,
	isTallScreen,
	onChange,
	onWriting,
}: {
	settings: QuoteSettings
	isTallScreen: boolean
	onChange: (change: Partial<QuoteSettings>) => void
	// Called with the lines measured for another typeface, case or height.
	onWriting: (writing: QuoteWriting) => void
}) {
	const { font, isLowerCase, stretch, isHtml } = settings
	useEffect(() => {
		const chosen = quoteSettings(isTallScreen)
		if (
			font === chosen.font &&
			isLowerCase === chosen.isLowerCase &&
			stretch === chosen.stretch
		) {
			onWriting(QUOTE_WRITING)
			return
		}
		let isCurrent = true
		// While another typeface loads, the words keep the last one.
		measureWriting({ font, isLowerCase, stretch }).then((writing) => {
			if (isCurrent) {
				onWriting(writing)
			}
		})
		return () => {
			isCurrent = false
		}
	}, [font, isLowerCase, stretch, isTallScreen, onWriting])

	const isUseless = (name: string) =>
		(isHtml ? ONLY_IN_SCENE : ONLY_AS_TEXT).includes(name)
	const shownValue = (name: (typeof SLIDERS)[number]["name"]) => {
		if (name === "font") {
			return TRIAL_FONTS[font]?.label
		}
		return IN_PERCENT.includes(name)
			? `${settings[name]} %`
			: `${settings[name]}`
	}
	return (
		// Above the indicator that Next.js shows in this corner in development.
		<details
			open={!isTallScreen}
			className="absolute bottom-20 left-4 z-10 max-h-[calc(100dvh-6rem)] w-56 overflow-y-auto rounded-xl bg-white p-1 text-slate-900 text-sm shadow-md"
		>
			<summary className="cursor-pointer rounded-lg px-3 py-1.5 hover:bg-slate-100">
				Quote
			</summary>
			<button
				type="button"
				onClick={() => onChange(flyAround(isTallScreen))}
				className="w-full cursor-pointer rounded-lg bg-slate-100 px-3 py-1.5 text-left font-medium hover:bg-slate-200"
			>
				Fly around the quote
			</button>
			{BOXES.map(({ name, label }) => (
				<label
					key={name}
					className="flex cursor-pointer items-center gap-2 px-3 py-1.5 has-disabled:text-slate-400"
				>
					<input
						type="checkbox"
						disabled={isUseless(name)}
						checked={settings[name]}
						onChange={(event) => onChange({ [name]: event.target.checked })}
					/>
					{label}
				</label>
			))}
			{SLIDERS.map(({ name, label, min, max, step }) => (
				<label
					key={name}
					className="block px-3 py-1.5 has-disabled:text-slate-400"
				>
					{label}: {shownValue(name)}
					<input
						type="range"
						className="block w-full cursor-pointer"
						disabled={isUseless(name)}
						min={min}
						max={max}
						step={step}
						value={settings[name]}
						aria-valuetext={shownValue(name)}
						onChange={(event) =>
							onChange({ [name]: event.target.valueAsNumber })
						}
					/>
				</label>
			))}
		</details>
	)
}
