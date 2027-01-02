// The Products that have an object, by their identifier. Apart from the objects themselves: the pages read
// this list, and three.js is only downloaded by those who will see an object turn (plan 010, D21).
export const OBJECT_IDS = [
	"spare-hook",
	"eye-patch",
	"wooden-leg",
	"bottle-of-rum",
	"treasure-map",
	"rum-compass",
	"secret-telling-parrot",
	"cutlass",
	"spyglass",
	"message-in-a-bottle",
	"black-flag",
	"empty-treasure-chest",
] as const

export type ObjectId = (typeof OBJECT_IDS)[number]

// The one Product that is a chest: something else comes out of it (plan 011, D12).
export const EMPTY_CHEST: ObjectId = "empty-treasure-chest"

export function findObjectId(productId: string): ObjectId | undefined {
	return OBJECT_IDS.find((id) => id === productId)
}
