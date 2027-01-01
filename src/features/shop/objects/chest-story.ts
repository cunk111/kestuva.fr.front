export type Pose = {
	isVisible: boolean
	y: number
	scale: number
	rotation: [x: number, y: number, z: number]
}

const NOWHERE: Pose = { isVisible: false, y: 0, scale: 0, rotation: [0, 0, 0] }

export function seaChestStoryAt(_time: number) {
	return {
		chest: NOWHERE,
		lidAngle: 0,
		product: NOWHERE,
		isProductBehindSea: false,
	}
}
