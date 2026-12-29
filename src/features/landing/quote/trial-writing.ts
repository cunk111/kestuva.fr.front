import { QUOTE_WRITING, type QuoteWriting } from "./quote-font"
import type { QuoteSettings } from "./quote-settings"

export const measureWriting = async (
	_: Pick<QuoteSettings, "font" | "isLowerCase" | "stretch">,
): Promise<QuoteWriting> => QUOTE_WRITING
