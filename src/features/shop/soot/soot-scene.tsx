"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { type RefObject, useMemo, useRef } from "react"
import { DoubleSide, type Group } from "three"
import { createRandom } from "@/features/low-poly/low-poly"
import { StudioLight } from "../objects/studio"
import {
	countSootBalls,
	createSootBalls,
	flee,
	type Place,
	poseOf,
	type SootBall,
} from "./fleeing"
import { buildSootBody, buildSootEyes } from "./soot-ball"

// Short enough for a slow computer to show the same flight as a fast one.
const STEP = 1 / 60

export type SootSceneProps = {
	isPaused: boolean
	// The one of the chest, so that they come out when it opens.
	clock: RefObject<number>
	porthole: RefObject<HTMLElement | null>
	// Called once the last one is out of the window.
	onLeft: () => void
}

// Over the whole page, for a few seconds. Every click goes through (plan 011, D4, D5).
export function SootScene(props: SootSceneProps) {
	return (
		<div
			aria-hidden
			// Stopped over the text, they would hide it: they let it show through.
			className={`pointer-events-none fixed inset-0 z-10 transition-opacity ${props.isPaused ? "opacity-15" : ""}`}
		>
			<Canvas
				frameloop={props.isPaused ? "demand" : "always"}
				dpr={[1, 2]}
				flat
				orthographic
				camera={{ position: [0, 0, 100], zoom: 1 }}
				// On its own element, where the one of the page does not reach.
				style={{ pointerEvents: "none" }}
			>
				<StudioLight />
				<SootBalls {...props} />
			</Canvas>
		</div>
	)
}

// The unit is the pixel, and the origin is the middle of the window.
function findPlace(porthole: HTMLElement): Place {
	const { left, top, width } = porthole.getBoundingClientRect()
	const { clientWidth, clientHeight } = document.documentElement
	return {
		width: clientWidth,
		height: clientHeight,
		x: left + width / 2 - clientWidth / 2,
		y: clientHeight / 2 - top - width / 2,
		diameter: width,
	}
}

function SootBalls({ clock, porthole, onLeft }: SootSceneProps) {
	const body = useMemo(buildSootBody, [])
	const eyes = useMemo(buildSootEyes, [])
	// Another flight at each visit.
	const random = useMemo(
		() => createRandom(1 + Math.floor(Math.random() * 1_000_000)),
		[],
	)
	const first = useMemo(
		() =>
			createSootBalls(
				countSootBalls({
					width: window.innerWidth,
					height: window.innerHeight,
				}),
				random,
			),
		[random],
	)
	const balls = useRef<SootBall[]>(first)
	const time = useRef(0)
	const drawn = useRef<(Group | null)[]>([])
	useFrame(() => {
		if (porthole.current === null) {
			return
		}
		const place = findPlace(porthole.current)
		// Stops with the clock, when the Pause toggle stops it (AC3.2).
		while (time.current + STEP <= clock.current) {
			time.current += STEP
			balls.current = balls.current.map((ball) =>
				flee(ball, time.current, STEP, place, random),
			)
		}
		for (const [index, ball] of balls.current.entries()) {
			const group = drawn.current[index]
			if (group) {
				const pose = poseOf(ball, time.current, place)
				group.visible = pose.isVisible
				group.position.x = pose.x
				group.position.y = pose.y
				group.scale.setScalar(pose.scale)
				group.rotation.set(...pose.rotation)
				const [, gaze] = group.children
				gaze?.scale.setY(pose.isBlinking ? 0.15 : 1)
			}
		}
		if (balls.current.every((ball) => ball.hasLeft)) {
			onLeft()
		}
	})
	return first.map((ball, index) => (
		<group
			key={ball.flees}
			ref={(group) => {
				drawn.current[index] = group
			}}
			visible={false}
		>
			<mesh geometry={body}>
				<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
			</mesh>
			<mesh geometry={eyes} position={[0, 0.16, 1.22]}>
				<meshBasicMaterial vertexColors />
			</mesh>
		</group>
	))
}
