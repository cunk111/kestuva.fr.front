import { useMemo } from "react"
import { BufferAttribute, BufferGeometry, Color } from "three"
import { createRandom } from "@/features/low-poly/low-poly"
import { Bush } from "./bush"
import { Campfire } from "./campfire"
import { Cave } from "./cave"
import { DerelictBoat } from "./derelict-boat"
import { Dock } from "./dock"
import { Fish } from "./fish"
import { Hammock } from "./hammock"
import { Hearts } from "./hearts"
import { HermitCrab } from "./hermit-crab"
import { Hut } from "./hut"
import {
	BUSHES,
	groundHeight,
	HERMIT_CRABS,
	outlineRadius,
	PALM_TREES,
	type Place,
	ROCKS,
} from "./island-layout"
import { Lake } from "./lake"
import { PalmTree } from "./palm-tree"
import { Rock } from "./rock"
import { SleepBubbles } from "./sleep-bubbles"
import type { ThemeSettings } from "./theme-settings"
import { TreasureChest } from "./treasure-chest"
import { Volcano } from "./volcano"
import { VolcanoSmoke } from "./volcano-smoke"
import { Waterfall } from "./waterfall"

const DRY_SAND = new Color("#f0e0ba")
const SLOPE_SAND = new Color("#dcc18a")
const WET_SAND = new Color("#bd9f6c")

// Rings of the beach, as shares of the way to the outline. They are closer together at the edge,
// where the shape changes most, and the last one is under water.
const RINGS = [
	0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42, 0.49, 0.56, 0.63, 0.7, 0.77, 0.84,
	0.89, 0.93, 0.965, 1, 1.05, 1.12,
]
const SECTORS = 72
const FLAT_UNTIL = 0.8

function sandColor(height: number, target: Color) {
	if (height > 0.42) {
		return target.copy(DRY_SAND)
	}
	if (height > 0.14) {
		return target.lerpColors(SLOPE_SAND, DRY_SAND, (height - 0.14) / 0.45)
	}
	return target.lerpColors(WET_SAND, SLOPE_SAND, Math.max(height, 0) / 0.14)
}

function buildBeach() {
	const random = createRandom(3)
	const points = RINGS.map((share) =>
		Array.from({ length: SECTORS }, (_, sector) => {
			// Uneven points on the flat part hide the regular grid under the sand.
			const isUneven = share > 0 && share < FLAT_UNTIL
			const shift = isUneven ? random() - 0.5 : 0
			const angle = ((sector + shift * 0.7) / SECTORS) * 2 * Math.PI
			const radius =
				outlineRadius(angle) * (share + (isUneven ? random() * 0.03 : 0))
			const place: Place = {
				x: Math.cos(angle) * radius,
				z: Math.sin(angle) * radius,
			}
			// Flatter near the centre, where triangles are so thin that bumps would look like rays.
			const roughness = 0.035 * Math.min(share / 0.3, 1)
			const bump = isUneven ? (random() - 0.5) * roughness : 0
			return { ...place, y: groundHeight(place) + bump }
		}),
	)

	const positions: number[] = []
	const colors: number[] = []
	const color = new Color()
	const point = (ring: number, sector: number) => {
		const found = points[ring]?.[sector % SECTORS]
		if (found === undefined) {
			throw new Error(`No point of the beach at ring ${ring}.`)
		}
		return found
	}
	const triangle = (corners: ReturnType<typeof point>[]) => {
		const height = corners.reduce((sum, { y }) => sum + y, 0) / corners.length
		sandColor(height, color).offsetHSL(0, 0, (random() - 0.5) * 0.014)
		for (const { x, y, z } of corners) {
			positions.push(x, y, z)
			color.toArray(colors, colors.length)
		}
	}
	for (let ring = 0; ring < RINGS.length - 1; ring += 1) {
		for (let sector = 0; sector < SECTORS; sector += 1) {
			const inner = point(ring, sector)
			const innerNext = point(ring, sector + 1)
			const outer = point(ring + 1, sector)
			const outerNext = point(ring + 1, sector + 1)
			triangle([inner, outerNext, outer])
			if (ring > 0) {
				triangle([inner, innerNext, outerNext])
			}
		}
	}

	const geometry = new BufferGeometry()
	geometry.setAttribute(
		"position",
		new BufferAttribute(new Float32Array(positions), 3),
	)
	geometry.setAttribute(
		"color",
		new BufferAttribute(new Float32Array(colors), 3),
	)
	geometry.computeVertexNormals()
	return geometry
}

function Beach() {
	const geometry = useMemo(buildBeach, [])
	return (
		<mesh geometry={geometry} receiveShadow>
			<meshLambertMaterial vertexColors flatShading />
		</mesh>
	)
}

export function Island({ settings }: { settings: ThemeSettings }) {
	return (
		<>
			<Beach />
			<Volcano isLavaLighting={settings.isLavaLighting} />
			<VolcanoSmoke color={settings.smoke} />
			<Cave />
			<Waterfall colors={settings.lake} />
			<Lake colors={settings.lake} isLavaLighting={settings.isLavaLighting} />
			{settings.areFishJumping && <Fish />}
			{settings.areHeartsRising && <Hearts />}
			<Hut />
			{settings.isSomeoneAsleep && <SleepBubbles />}
			<Dock />
			<DerelictBoat />
			<Hammock />
			<TreasureChest />
			<Campfire isLit={settings.isCampfireLit} />
			{PALM_TREES.map((tree) => (
				<PalmTree key={tree.seed} tree={tree} />
			))}
			{BUSHES.map((bush) => (
				<Bush key={bush.seed} bush={bush} />
			))}
			{HERMIT_CRABS.map((crab) => (
				<HermitCrab key={crab.seed} crab={crab} />
			))}
			{ROCKS.map((rock) => (
				<Rock key={rock.seed} rock={rock} />
			))}
		</>
	)
}
