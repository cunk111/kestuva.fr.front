import type { ObjectId } from "./object-ids"

export type TurningObjectProps = {
	id: ObjectId
	isPaused: boolean
	// Called once the first picture is drawn.
	onReady: () => void
}

export function TurningObject(_props: TurningObjectProps) {
	return null
}
