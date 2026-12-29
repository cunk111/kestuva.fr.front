import type { QuoteWriting } from "./quote-font"
import type { QuoteSettings } from "./quote-settings"

export function QuotePanel(_: {
	settings: QuoteSettings
	isTallScreen: boolean
	onChange: (change: Partial<QuoteSettings>) => void
	onWriting: (writing: QuoteWriting) => void
}) {
	return null
}
