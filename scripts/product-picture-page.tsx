import { createRoot } from "react-dom/client"
import { ChestScene } from "../src/features/shop/objects/chest-scene"
import { findObjectId } from "../src/features/shop/objects/object-ids"
import { TurningObject } from "../src/features/shop/objects/turning-object"

// What capture-product-pictures.ts opens: one scene, at its first moment.
const root = document.querySelector<HTMLElement>("[data-picture]")
const picture = root?.dataset.picture ?? ""
const id = findObjectId(picture)
const scene = {
	isPaused: true,
	onReady: () => root?.setAttribute("data-drawn", ""),
}
if (root !== null) {
	createRoot(root).render(
		id === undefined ? (
			// Any Product will do: it is still in the chest.
			<ChestScene {...scene} id="spare-hook" />
		) : (
			<TurningObject {...scene} id={id} />
		),
	)
}
