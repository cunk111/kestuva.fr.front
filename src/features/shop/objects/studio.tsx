"use client"

import { Canvas } from "@react-three/fiber"
import type { ReactNode } from "react"

// A long lens, from a little above, and just far enough for a ball of radius 1, in which every object fits
// (objects.ts).
export const HALF_VIEW = (10 * Math.PI) / 180
export const DISTANCE = 1 / Math.sin(HALF_VIEW)
export const LOOKS_DOWN = 0.24

type StudioProps = {
	isPaused: boolean
	// How much room there is around that ball: 1 for none.
	width?: number
	children: ReactNode
}

export function Studio({ isPaused, width = 1, children }: StudioProps) {
	return (
		<Canvas
			frameloop={isPaused ? "demand" : "always"}
			dpr={[1, 2]}
			flat
			camera={{
				fov: (2 * Math.atan(Math.tan(HALF_VIEW) * width) * 180) / Math.PI,
				position: [
					0,
					DISTANCE * Math.sin(LOOKS_DOWN),
					DISTANCE * Math.cos(LOOKS_DOWN),
				],
			}}
		>
			<StudioLight />
			{children}
		</Canvas>
	)
}

// The same in all the Themes, like the light of the still pictures (plan 010, D19).
export function StudioLight() {
	return (
		<>
			<hemisphereLight args={["#ffffff", "#b99a86", 2.1]} />
			<directionalLight position={[-3, 5, 4]} color="#fff3dc" intensity={2.6} />
		</>
	)
}
