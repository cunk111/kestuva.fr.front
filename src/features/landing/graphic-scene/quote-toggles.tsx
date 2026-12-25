export type QuoteLook = { isLowerCase: boolean; facesCamera: boolean }

const TOGGLES = [
	{ name: "isLowerCase", label: "Lowercase" },
	{ name: "facesCamera", label: "Face the camera" },
] as const

// Throwaway trial: compares the looks of the quote without reloading the page.
export function QuoteToggles({
	look,
	onLookChange,
}: {
	look: QuoteLook
	onLookChange: (look: QuoteLook) => void
}) {
	return (
		<div className="absolute bottom-20 left-4 z-10 flex flex-col rounded-xl bg-white p-1 text-slate-900 text-sm shadow-md sm:bottom-6">
			{TOGGLES.map(({ name, label }) => (
				<label
					key={name}
					className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-slate-100"
				>
					<input
						type="checkbox"
						checked={look[name]}
						onChange={(event) =>
							onLookChange({ ...look, [name]: event.target.checked })
						}
					/>
					{label}
				</label>
			))}
		</div>
	)
}
