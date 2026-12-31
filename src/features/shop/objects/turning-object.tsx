"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import { DoubleSide, type Mesh } from "three"
import type { ObjectId } from "./object-ids"
import { buildObject, hasGlass } from "./objects"
import { turnFrom } from "./turning"

// A long lens, from a little above, and just far enough for the ball that holds the object (objects.ts).
const FIELD_OF_VIEW_DEGREES = 20
const DISTANCE = 1 / Math.sin(((FIELD_OF_VIEW_DEGREES / 2) * Math.PI) / 180)
const LOOKS_DOWN = 0.24

// The still picture shows this side, and the object starts from it.
const STARTING_ANGLE = -0.5

export type TurningObjectProps = {
	id: ObjectId
	isPaused: boolean
	// Called once the first picture is drawn.
	onReady: () => void
}

// The light is the same in all the Themes, like the one of the still picture (plan 010, D19).
export function TurningObject({ id, isPaused, onReady }: TurningObjectProps) {
	return (
		<Canvas
			frameloop={isPaused ? "demand" : "always"}
			dpr={[1, 2]}
			flat
			camera={{
				fov: FIELD_OF_VIEW_DEGREES,
				position: [
					0,
					DISTANCE * Math.sin(LOOKS_DOWN),
					DISTANCE * Math.cos(LOOKS_DOWN),
				],
			}}
		>
			<hemisphereLight args={["#ffffff", "#b99a86", 2.1]} />
			<directionalLight position={[-3, 5, 4]} color="#fff3dc" intensity={2.6} />
			<Turning id={id} isPaused={isPaused} onReady={onReady} />
		</Canvas>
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
