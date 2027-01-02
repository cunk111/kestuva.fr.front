import { useFrame } from "@react-three/fiber"
import { createRoot } from "react-dom/client"
import { DoubleSide } from "three"
import { ChestScene } from "../src/features/shop/objects/chest-scene"
import {
	EMPTY_CHEST,
	findObjectId,
	type ObjectId,
} from "../src/features/shop/objects/object-ids"
import { buildObject, hasGlass } from "../src/features/shop/objects/objects"
import { Studio } from "../src/features/shop/objects/studio"
import { STARTING_ANGLE } from "../src/features/shop/objects/turning"

type PictureProps = { id: ObjectId; onReady: () => void }

function StillObject({ id, onReady }: PictureProps) {
	const geometry = buildObject(id)
	// This runs just before the picture, which is there at the next frame of the browser.
	useFrame(() => {
		requestAnimationFrame(onReady)
	})
	return (
		<mesh geometry={geometry} rotation-y={STARTING_ANGLE}>
			<meshLambertMaterial
				vertexColors
				flatShading
				side={DoubleSide}
				transparent={hasGlass(geometry)}
			/>
		</mesh>
	)
}

// What capture-product-pictures.ts opens: an object, or a chest at the first moment of its scene.
const root = document.querySelector<HTMLElement>("[data-picture]")
const picture = root?.dataset.picture ?? ""
const id = findObjectId(picture)
const onReady = () => root?.setAttribute("data-drawn", "")
if (root !== null) {
	createRoot(root).render(
		id === undefined ? (
			<ChestScene
				// Any other Product gives the Sea chest: it is still inside.
				id={picture === `${EMPTY_CHEST}-closed` ? EMPTY_CHEST : "spare-hook"}
				isPaused
				clock={{ current: 0 }}
				onReady={onReady}
			/>
		) : (
			<Studio isPaused>
				<StillObject id={id} onReady={onReady} />
			</Studio>
		),
	)
}
