export type PortholeLayout = {
	isStacked: boolean
	centreX: number
	centreY: number
	diameter: number
	formLeft: number
	formTop: number
	formWidth: number
}

export function portholeLayout(width: number, height: number): PortholeLayout {
	return {
		isStacked: width === height,
		centreX: 0,
		centreY: 0,
		diameter: width,
		formLeft: 0,
		formTop: 0,
		formWidth: width,
	}
}
