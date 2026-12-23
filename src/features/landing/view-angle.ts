export type View = {
	angle: number
	stepLeft: number
	isLeftAlone: boolean
}

export const STARTING_VIEW: View = { angle: 0, stepLeft: 0, isLeftAlone: true }

export function dragView(view: View, _pixels: number, _radius: number): View {
	return view
}

export function stepView(view: View, _steps: number): View {
	return view
}

export function advanceView(
	view: View,
	_elapsed: number,
	_isPaused: boolean,
): View {
	return view
}
