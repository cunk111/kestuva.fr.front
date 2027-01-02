"use client"

import { useFrame } from "@react-three/fiber"
import { type Ref, type RefObject, useMemo, useRef } from "react"
import { DoubleSide, type Group, type Mesh, type Object3D } from "three"
import { emptyChestStoryAt, type Pose, seaChestStoryAt } from "./chest-story"
import { buildDeadLeaf } from "./dead-leaf"
import { buildChestParts } from "./empty-treasure-chest"
import { EMPTY_CHEST, type ObjectId } from "./object-ids"
import { buildObject, hasGlass } from "./objects"
import { cutOut } from "./shapes"
import { DISTANCE, HALF_VIEW, LOOKS_DOWN, Studio } from "./studio"
import { stepOf } from "./turning"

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

// In front of the chest.
const MASK_NEARNESS = 2
const LEAF_NEARNESS = 1

// Nearer to the lens, and smaller for that, so that it covers the same place on the screen.
function nearer(distance: number) {
	return { "position-z": distance, scale: (DISTANCE - distance) / DISTANCE }
}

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

export type ChestSceneProps = {
	id: ObjectId
	isPaused: boolean
	// The seconds since the chest started, which this scene counts, for what must move with it.
	clock: RefObject<number>
	// Called once the first picture is drawn.
	onReady: () => void
}

// The Product comes out of the Sea chest, then turns (AC1.1, AC1.2). The empty treasure chest is a Product
// itself: it stays, and a dead leaf comes out (AC2.1, AC2.3).
export function ChestScene(props: ChestSceneProps) {
	return (
		<Studio isPaused={props.isPaused} width={SCENE_WIDTH}>
			{/* Faces the lens: y goes up the screen. */}
			<group rotation-x={-LOOKS_DOWN}>
				{props.id === EMPTY_CHEST ? (
					<EmptyChest {...props} />
				) : (
					<OutOfSeaChest {...props} />
				)}
			</group>
		</Studio>
	)
}

function OutOfSeaChest({ id, isPaused, clock, onReady }: ChestSceneProps) {
	const object = useMemo(() => buildObject(id), [id])
	const mask = useMemo(buildSeaMask, [])
	const product = useRef<Mesh>(null)
	const chest = useRef<Group>(null)
	const lid = useRef<Mesh>(null)
	useStory({ isPaused, clock, onReady }, (time) => {
		const story = seaChestStoryAt(time)
		pose(product.current, story.product)
		if (product.current) {
			product.current.renderOrder = story.isProductBehindSea
				? BEHIND_ORDER
				: IN_FRONT_ORDER
		}
		pose(chest.current, story.chest)
		turnLid(lid.current, story.lidAngle)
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
			<mesh geometry={mask} {...nearer(MASK_NEARNESS)} renderOrder={MASK_ORDER}>
				{/* Hides what comes after it, and lets the sea of the page show through (D6). */}
				<meshBasicMaterial colorWrite={false} transparent />
			</mesh>
			<Chest chest={chest} lid={lid} />
		</>
	)
}

function EmptyChest({ isPaused, clock, onReady }: ChestSceneProps) {
	const deadLeaf = useMemo(buildDeadLeaf, [])
	const chest = useRef<Group>(null)
	const lid = useRef<Mesh>(null)
	const leaf = useRef<Mesh>(null)
	useStory({ isPaused, clock, onReady }, (time) => {
		const story = emptyChestStoryAt(time)
		pose(chest.current, story.chest)
		turnLid(lid.current, story.lidAngle)
		pose(leaf.current, story.leaf)
	})
	return (
		<>
			<Chest chest={chest} lid={lid} />
			<group {...nearer(LEAF_NEARNESS)}>
				<mesh ref={leaf} geometry={deadLeaf}>
					<meshLambertMaterial vertexColors flatShading side={DoubleSide} />
				</mesh>
			</group>
		</>
	)
}

// One clock for everything that moves, which the Pause toggle stops (AC3.2, D7).
function useStory(
	{ isPaused, clock, onReady }: Omit<ChestSceneProps, "id">,
	show: (time: number) => void,
) {
	const isDrawn = useRef(false)
	useFrame((_, elapsed) => {
		if (!isDrawn.current) {
			isDrawn.current = true
			clock.current = 0
			// This runs just before the first picture, which is there at the next frame of the browser.
			requestAnimationFrame(onReady)
		} else if (!isPaused) {
			clock.current += stepOf(elapsed)
		}
		show(clock.current)
	})
}

function pose(
	object: Object3D | null,
	{ isVisible, x, y, scale, rotation }: Pose,
) {
	if (object) {
		object.visible = isVisible
		object.position.x = x
		object.position.y = y
		object.scale.setScalar(scale)
		object.rotation.set(...rotation)
	}
}

function turnLid(lid: Mesh | null, angle: number) {
	if (lid) {
		lid.rotation.x = angle
	}
}

type ChestProps = { chest: Ref<Group>; lid: Ref<Mesh> }

function Chest({ chest, lid }: ChestProps) {
	const parts = useMemo(buildChestParts, [])
	return (
		<group ref={chest}>
			<mesh geometry={parts.box} renderOrder={BEHIND_ORDER}>
				<ChestMaterial />
			</mesh>
			<mesh
				ref={lid}
				geometry={parts.lid}
				position={parts.hinge}
				renderOrder={BEHIND_ORDER}
			>
				<ChestMaterial />
			</mesh>
		</group>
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
