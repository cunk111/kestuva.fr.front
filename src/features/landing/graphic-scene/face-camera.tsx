import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useRef } from "react"
import type { Group } from "three"

// Keeps the object it is in parallel to the screen, and gives it its own turn back when it goes: only
// the panel of settings shows it (plan 005, D5).
export function FaceCamera({ turn }: { turn: number }) {
	const marker = useRef<Group>(null)
	const invalidate = useThree((state) => state.invalidate)
	// TurningCamera has already moved the camera for this picture.
	useFrame(({ camera }) => {
		marker.current?.parent?.quaternion.copy(camera.quaternion)
	})
	useLayoutEffect(() => {
		const object = marker.current?.parent
		// While paused, a picture is drawn only when asked for.
		invalidate()
		return () => {
			object?.rotation.set(0, turn, 0)
			invalidate()
		}
	}, [turn, invalidate])
	return <group ref={marker} />
}
