import { createRoot } from "react-dom/client"
import { findObjectId } from "../src/features/shop/objects/object-ids"
import { TurningObject } from "../src/features/shop/objects/turning-object"

// What capture-product-pictures.ts opens: one object, before it starts to turn.
const root = document.querySelector<HTMLElement>("[data-object]")
const id = findObjectId(root?.dataset.object ?? "")
if (root !== null && id !== undefined) {
	createRoot(root).render(
		<TurningObject
			id={id}
			isPaused
			onReady={() => root.setAttribute("data-drawn", "")}
		/>,
	)
}
