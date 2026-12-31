import type { BufferGeometry } from "three"
import { buildBlackFlag } from "./black-flag"
import { buildBottleOfRum } from "./bottle-of-rum"
import { buildCutlass } from "./cutlass"
import { buildEmptyTreasureChest } from "./empty-treasure-chest"
import { buildEyePatch } from "./eye-patch"
import { buildMessageInABottle } from "./message-in-a-bottle"
import type { ObjectId } from "./object-ids"
import { buildRumCompass } from "./rum-compass"
import { buildSecretTellingParrot } from "./secret-telling-parrot"
import { buildSpareHook } from "./spare-hook"
import { buildSpyglass } from "./spyglass"
import { buildTreasureMap } from "./treasure-map"
import { buildWoodenLeg } from "./wooden-leg"

const BUILDERS: Readonly<Record<ObjectId, () => BufferGeometry>> = {
	"spare-hook": buildSpareHook,
	"eye-patch": buildEyePatch,
	"wooden-leg": buildWoodenLeg,
	"bottle-of-rum": buildBottleOfRum,
	"treasure-map": buildTreasureMap,
	"rum-compass": buildRumCompass,
	"secret-telling-parrot": buildSecretTellingParrot,
	cutlass: buildCutlass,
	spyglass: buildSpyglass,
	"message-in-a-bottle": buildMessageInABottle,
	"black-flag": buildBlackFlag,
	"empty-treasure-chest": buildEmptyTreasureChest,
}

// Whatever its size, an object ends up in a ball of radius 1 around the point it turns on: the camera then
// shows all of it at every moment of the turn.
export function buildObject(id: ObjectId): BufferGeometry {
	const geometry = BUILDERS[id]().center()
	const position = geometry.getAttribute("position")
	let farthest = 0
	for (let corner = 0; corner < position.count; corner += 1) {
		farthest = Math.max(
			farthest,
			Math.hypot(
				position.getX(corner),
				position.getY(corner),
				position.getZ(corner),
			),
		)
	}
	const scale = 1 / farthest
	return geometry.scale(scale, scale, scale)
}

// Most objects are opaque. Where there is glass, the colours have a fourth number: their opacity.
export function hasGlass(geometry: BufferGeometry) {
	return geometry.getAttribute("color").itemSize === 4
}
