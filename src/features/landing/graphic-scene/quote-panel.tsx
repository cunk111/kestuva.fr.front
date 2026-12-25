import { QUOTE_FONTS } from "./quote-font"
import { changeQuoteLook, useQuoteLook } from "./quote-look"

const TOGGLES = [
	{ name: "isLowerCase", label: "Lowercase" },
	{ name: "facesCamera", label: "Face the camera" },
	{ name: "isHtml", label: "HTML overlay" },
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
] as const

// Throwaway trial: compares the looks of the quote without reloading the page.
export function QuotePanel() {
	const look = useQuoteLook()
	const values = {
		font: QUOTE_FONTS[look.font]?.label,
		size: `${look.size} %`,
		height: `${look.height} %`,
		rise: `${look.rise} %`,
	}
	return (
		<details
			open
			className="absolute bottom-32 left-4 z-10 w-56 rounded-xl bg-white p-1 text-slate-900 text-sm shadow-md lg:bottom-6"
		>
			<summary className="cursor-pointer rounded-lg px-3 py-1.5 hover:bg-slate-100">
				Quote
			</summary>
			{TOGGLES.map(({ name, label }) => (
				<label
					key={name}
					className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-slate-100 has-disabled:cursor-default has-disabled:text-slate-400"
				>
					<input
						type="checkbox"
						// HTML text always faces the screen.
						disabled={name === "facesCamera" && look.isHtml}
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
						disabled={name === "rise" && !look.isHtml}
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
