import { useTranslations } from "next-intl"
import { SleepBubbles } from "./sleep-bubbles"

const LABEL_ID = "loading-spinner-label"

export function LoadingSpinner() {
	const t = useTranslations("Landing")
	return (
		<div role="status" aria-labelledby={LABEL_ID} className="relative size-40">
			<span id={LABEL_ID} className="sr-only">
				{t("loading")}
			</span>
			<div
				data-testid="spinner-ring"
				aria-hidden="true"
				className="absolute inset-0 animate-spinner-turn rounded-full border-8 border-sky-200 border-t-sky-700"
			/>
			<div
				data-testid="spinner-sleep-bubbles"
				aria-hidden="true"
				className="absolute inset-0 text-sky-700"
			>
				<SleepBubbles />
			</div>
		</div>
	)
}
