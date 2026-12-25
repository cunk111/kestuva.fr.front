// Written in the next commit.
export function useArrowKeys(_view: {
	isActive: boolean
	// Steps to the right; a step to the left is -1.
	onTurn: (steps: number) => void
	// Steps up; a step down is -1.
	onTilt: (steps: number) => void
}) {}
