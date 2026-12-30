import { type RootState, useFrame } from "@react-three/fiber"
import {
	createContext,
	type ReactNode,
	type RefObject,
	useContext,
	useRef,
} from "react"
import type { Theme } from "@/features/theme/theme"
import { advanceClock, type SceneClock, START_OF_CLOCK } from "./motion"

const SceneClockContext = createContext<RefObject<SceneClock>>({
	current: START_OF_CLOCK,
})

// The scene has its own clock, because React Three Fiber's keeps running while the scene is
// paused: everything would jump when it starts again.
export function SceneTime({
	theme,
	isPaused,
	children,
}: {
	theme: Theme
	isPaused: boolean
	children: ReactNode
}) {
	const clock = useRef(START_OF_CLOCK)
	return (
		<SceneClockContext value={clock}>
			<Tick clock={clock} theme={theme} isPaused={isPaused} />
			{children}
		</SceneClockContext>
	)
}

function Tick({
	clock,
	theme,
	isPaused,
}: {
	clock: RefObject<SceneClock>
	theme: Theme
	isPaused: boolean
}) {
	useFrame(({ camera }, elapsed) => {
		// TurningCamera has already moved the camera: it comes first in the scene.
		const viewAngle = Math.atan2(camera.position.x, camera.position.z)
		clock.current = advanceClock(clock.current, {
			elapsed,
			isPaused,
			theme,
			viewAngle,
		})
	})
	return null
}

// Runs before each picture with the time of the scene, in seconds. "move" changes three.js objects
// directly: going through React 60 times a second would be too slow.
export function useMotion(move: (time: number, state: RootState) => void) {
	const clock = useContext(SceneClockContext)
	useFrame((state) => move(clock.current.time, state))
}

// The same for what each Theme tells from its start (plan 004, D3): the Theme, the seconds since it
// was shown, the angle of the view at that moment, and the time of the scene, which the sea follows.
export function useThemeMotion(
	move: (
		theme: Theme,
		time: number,
		viewAngle: number,
		sceneTime: number,
	) => void,
) {
	const clock = useContext(SceneClockContext)
	useFrame(() => {
		const { theme, time, themeStart, viewAngle } = clock.current
		if (theme !== undefined) {
			move(theme, time - themeStart, viewAngle, time)
		}
	})
}
