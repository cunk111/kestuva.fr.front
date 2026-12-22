const LABEL_ID = "loading-spinner-label"

// Staggered so that one letter rises after another, like breathing in sleep.
const SLEEP_BUBBLE_DELAYS_IN_SECONDS = [0, 0.75, 1.5, 2.25]

export function LoadingSpinner() {
	return (
		<div role="status" aria-labelledby={LABEL_ID} className="relative size-40">
			<span id={LABEL_ID} className="sr-only">
				Loading
			</span>
			<div
				data-testid="spinner-ring"
				aria-hidden="true"
				className="absolute inset-0 animate-spinner-turn rounded-full border-8 border-sky-200 border-t-sky-700"
			/>
			<div
				data-testid="spinner-sleep-bubbles"
				aria-hidden="true"
				className="absolute inset-0 font-semibold text-sky-700 text-xl"
			>
				{SLEEP_BUBBLE_DELAYS_IN_SECONDS.map((delay) => (
					<span
						key={delay}
						className="absolute top-1/2 left-1/2 animate-sleep-bubble opacity-0"
						style={{ animationDelay: `${delay}s` }}
					>
						z
					</span>
				))}
			</div>
		</div>
	)
}
