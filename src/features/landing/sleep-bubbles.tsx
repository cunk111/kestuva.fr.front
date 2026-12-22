"use client"

import { useEffect, useRef, useState } from "react"
import { BUBBLE_COUNT, firstBirths, rebirth, styleOf } from "./sleep-bubble"

// The server and the first browser render must match, so randomness starts after hydration.
const MIDDLE_OF_EVERY_RANGE = () => 0.5

export function SleepBubbles() {
	const nextId = useRef(BUBBLE_COUNT)
	const [living, setLiving] = useState(() =>
		firstBirths(MIDDLE_OF_EVERY_RANGE, 0),
	)

	useEffect(() => {
		setLiving(firstBirths(Math.random, nextId.current))
		nextId.current += BUBBLE_COUNT
	}, [])

	function replace(deadId: number) {
		const newId = nextId.current
		nextId.current += 1
		setLiving((current) => rebirth(current, deadId, newId, Math.random))
	}

	return living.map((entry) => (
		<span
			key={entry.id}
			className="absolute top-1/2 left-1/2 animate-sleep-bubble opacity-0"
			style={styleOf(entry)}
			onAnimationEnd={() => replace(entry.id)}
		>
			z
		</span>
	))
}
