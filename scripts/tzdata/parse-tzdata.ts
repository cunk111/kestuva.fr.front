export type Coordinates = { latitude: number; longitude: number }

export function parseCoordinates(_iso6709: string): Coordinates | undefined {
	return undefined
}

export function buildReferencePlaces(
	_zone1970Tab: string,
	_backward: string,
): Record<string, Coordinates> {
	return {}
}

export function renderReferencePlacesModule(
	_tzdataVersion: string,
	_places: Readonly<Record<string, Coordinates>>,
): string {
	return ""
}
