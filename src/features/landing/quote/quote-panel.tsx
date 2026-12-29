import type { QuoteSettings } from "./quote-settings"

type Slider = {
	name: Exclude<keyof QuoteSettings, "hasRay" | "facesCamera">
	label: string
	min: number
	max: number
	step: number
}

const WORDS: readonly Slider[] = [
	{ name: "width", label: "Width of the words", min: 4, max: 20, step: 0.1 },
	{ name: "behind", label: "Behind the island", min: 0, max: 40, step: 0.5 },
	{ name: "toTheLeft", label: "To the left", min: -20, max: 20, step: 0.1 },
	{ name: "height", label: "Height of the words", min: 0, max: 20, step: 0.1 },
]

const CIRCLE: readonly Slider[] = [
	{
		name: "circleRadius",
		label: "Radius of the circle",
		min: 9,
		max: 28,
		step: 0.5,
	},
	{
		name: "circleHeight",
		label: "Height of the circle",
		min: 5,
		max: 24,
		step: 0.5,
	},
]

// A tool to try the Quote and the circle of the seaplane by Day, in development only (plan 005, D5).
// Its values are those of quote-settings.ts, to be copied there once chosen.
export function QuotePanel({
	settings,
	showsQuote,
	onChange,
}: {
	settings: QuoteSettings
	// On a tall screen, the words are text of the page: only the circle can change.
	showsQuote: boolean
	onChange: (change: Partial<QuoteSettings>) => void
}) {
	return (
		// Above the indicator that Next.js shows in this corner in development.
		<details
			open={showsQuote}
			className="absolute bottom-20 left-4 z-10 max-h-[calc(100dvh-9rem)] w-56 overflow-y-auto rounded-xl bg-white p-1 text-slate-900 text-sm shadow-md"
		>
			<summary className="cursor-pointer rounded-lg px-3 py-1.5 hover:bg-slate-100">
				Quote settings
			</summary>
			{[...(showsQuote ? WORDS : []), ...CIRCLE].map(
				({ name, label, min, max, step }) => (
					<label key={name} className="block px-3 py-1.5">
						{label}: {settings[name]}
						<input
							type="range"
							className="block w-full cursor-pointer"
							min={min}
							max={max}
							step={step}
							value={settings[name]}
							onChange={(event) =>
								onChange({ [name]: event.target.valueAsNumber })
							}
						/>
					</label>
				),
			)}
			{showsQuote && (
				<label className="flex cursor-pointer items-center gap-2 px-3 py-1.5">
					<input
						type="checkbox"
						checked={settings.facesCamera}
						onChange={(event) =>
							onChange({ facesCamera: event.target.checked })
						}
					/>
					Face the camera
				</label>
			)}
			<label className="flex cursor-pointer items-center gap-2 px-3 py-1.5">
				<input
					type="checkbox"
					checked={settings.hasRay}
					onChange={(event) => onChange({ hasRay: event.target.checked })}
				/>
				Red ray to the sea
			</label>
		</details>
	)
}
