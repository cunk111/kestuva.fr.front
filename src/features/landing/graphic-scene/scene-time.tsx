import { type RootState, useFrame } from "@react-three/fiber"
import {
	createContext,
	type ReactNode,
	type RefObject,
	useContext,
	useRef,
} from "react"
import { advanceTime } from "./motion"

const SceneTimeContext = createContext<RefObject<number>>({ current: 0 })

// The scene has its own clock, because React Three Fiber's keeps running while the scene is
// paused: everything would jump when it starts again.
export function SceneTime({
	isPaused,
	children,
}: {
	isPaused: boolean
	children: ReactNode
}) {
	const time = useRef(0)
	return (
		<SceneTimeContext value={time}>
			<Tick time={time} isPaused={isPaused} />
			{children}
		</SceneTimeContext>
	)
}

function Tick({
	time,
	isPaused,
}: {
	time: RefObject<number>
	isPaused: boolean
}) {
	useFrame((_, elapsed) => {
		if (!isPaused) {
			time.current = advanceTime(time.current, elapsed)
		}
	})
	return null
}

// Runs before each picture with the time of the scene, in seconds. "move" changes three.js objects
// directly: going through React 60 times a second would be too slow.
export function useMotion(move: (time: number, state: RootState) => void) {
	const time = useContext(SceneTimeContext)
	useFrame((state) => move(time.current, state))
}
