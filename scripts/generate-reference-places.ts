export type FetchText = (url: string) => Promise<string>

export async function generateReferencePlacesModule(
	_tzdataVersion: string,
	_fetchText: FetchText,
): Promise<string> {
	return ""
}
