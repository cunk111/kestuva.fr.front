"use client"

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import { DoubleSide, type Group, type Mesh, type Object3D } from "three"
import { type Pose, seaChestStoryAt } from "./chest-story"
import { buildChestParts } from "./empty-treasure-chest"
import { buildObject, hasGlass } from "./objects"
import { cutOut } from "./shapes"
import { DISTANCE, HALF_VIEW, LOOKS_DOWN, Studio } from "./studio"
import { stepOf } from "./turning"
import type { TurningObjectProps } from "./turning-object"

export type ChestSceneProps = TurningObjectProps

// This scene fills the whole Porthole, in which the picture of a Product takes 76 %.
export const SCENE_WIDTH = 1 / 0.76

// The front wave of the Porthole (product-porthole.tsx), in hundredths of its width, from its top left.
const WAVE = [
	[0, 82],
	[22, 78],
	[46, 83],
	[70, 79],
	[100, 83],
] as const

// Nearer than the chest, and smaller for that, so that it covers the same place on the screen.
const MASK_NEARNESS = 2
const MASK_SCALE = (DISTANCE - MASK_NEARNESS) / DISTANCE

function buildSeaMask() {
	const half = SCENE_WIDTH / Math.cos(HALF_VIEW)
	const onScreen = WAVE.map(
		([x, y]) => [(x / 50 - 1) * half, (1 - y / 50) * half] as const,
	)
	return cutOut([...onScreen, [half, -2 * half], [-half, -2 * half]], 0.01)
}

// The mask hides what is drawn after it: the Sea chest always, and the Product until it has jumped out of the
// water. three.js draws what has glass last, so all of them are said to be transparent: only then does this
// order count for each Product.
const IN_FRONT_ORDER = 0
const MASK_ORDER = 1
const BEHIND_ORDER = 2

function take(object: Object3D, { isVisible, y, scale, rotation }: Pose) {
	object.visible = isVisible
	object.position.y = y
	object.scale.setScalar(scale)
	object.rotation.set(...rotation)
}

// The Product comes out of the Sea chest, then turns (AC1.1, AC1.2).
export function ChestScene(props: TurningObjectProps) {
	return (
		<Studio isPaused={props.isPaused} width={SCENE_WIDTH}>
			{/* Faces the lens: y goes up the screen. */}
			<group rotation-x={-LOOKS_DOWN}>
				<Story {...props} />
			</group>
		</Studio>
	)
}

function Story({ id, isPaused, onReady }: TurningObjectProps) {
	const object = useMemo(() => buildObject(id), [id])
	const { box, lid, hinge } = useMemo(buildChestParts, [])
	const mask = useMemo(buildSeaMask, [])
	const product = useRef<Mesh>(null)
	const chest = useRef<Group>(null)
	const openingLid = useRef<Mesh>(null)
	const time = useRef<number>(undefined)
	useFrame((_, elapsed) => {
		if (time.current === undefined) {
			time.current = 0
			// This runs just before the first picture, which is there at the next frame of the browser.
			requestAnimationFrame(onReady)
		} else if (!isPaused) {
			time.current += stepOf(elapsed)
		}
		if (product.current && chest.current && openingLid.current) {
			const story = seaChestStoryAt(time.current)
			take(product.current, story.product)
			product.current.renderOrder = story.isProductBehindSea
				? BEHIND_ORDER
				: IN_FRONT_ORDER
			take(chest.current, story.chest)
			openingLid.current.rotation.x = story.lidAngle
		}
	})
	return (
		<>
			<mesh ref={product} geometry={object}>
				<meshLambertMaterial
					vertexColors
					flatShading
					side={DoubleSide}
					transparent
					forceSinglePass={!hasGlass(object)}
				/>
			</mesh>
			<mesh
				geometry={mask}
				position-z={MASK_NEARNESS}
				scale={MASK_SCALE}
				renderOrder={MASK_ORDER}
			>
				{/* Hides what comes after it, and lets the sea of the page show through (D6). */}
				<meshBasicMaterial colorWrite={false} transparent />
			</mesh>
			<group ref={chest}>
				<mesh geometry={box} renderOrder={BEHIND_ORDER}>
					<ChestMaterial />
				</mesh>
				<mesh
					ref={openingLid}
					geometry={lid}
					position={hinge}
					renderOrder={BEHIND_ORDER}
				>
					<ChestMaterial />
				</mesh>
			</group>
		</>
	)
}

function ChestMaterial() {
	return (
		<meshLambertMaterial
			vertexColors
			flatShading
			side={DoubleSide}
			transparent
			forceSinglePass
		/>
	)
}
