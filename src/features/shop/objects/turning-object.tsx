"use client"

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import { DoubleSide, type Mesh } from "three"
import type { ObjectId } from "./object-ids"
import { buildObject, hasGlass } from "./objects"
import { Studio } from "./studio"
import { STARTING_ANGLE, turnFrom } from "./turning"

export type TurningObjectProps = {
	id: ObjectId
	isPaused: boolean
	// Called once the first picture is drawn.
	onReady: () => void
}

export function TurningObject(props: TurningObjectProps) {
	return (
		<Studio isPaused={props.isPaused}>
			<Turning {...props} />
		</Studio>
	)
}

function Turning({ id, isPaused, onReady }: TurningObjectProps) {
	const geometry = useMemo(() => buildObject(id), [id])
	const mesh = useRef<Mesh>(null)
	const isDrawn = useRef(false)
	useFrame((_, elapsed) => {
		if (!isDrawn.current) {
			isDrawn.current = true
			// This runs just before the first picture, which is there at the next frame of the browser.
			requestAnimationFrame(onReady)
		} else if (mesh.current !== null && !isPaused) {
			mesh.current.rotation.y = turnFrom(mesh.current.rotation.y, elapsed)
		}
	})
	return (
		<mesh ref={mesh} geometry={geometry} rotation-y={STARTING_ANGLE}>
			<meshLambertMaterial
				vertexColors
				flatShading
				side={DoubleSide}
				transparent={hasGlass(geometry)}
			/>
		</mesh>
	)
}
