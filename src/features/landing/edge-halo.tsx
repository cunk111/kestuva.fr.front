import type { Theme } from "@/features/theme/theme"
import styles from "./edge-halo.module.css"

// Tom judges these colours by eye: the light stands out from the sky and the sea of its Theme, and
// the arrow from the light.
const COLOURS: Readonly<Record<Theme, { light: string; arrow: string }>> = {
	Day: { light: "255 216 128", arrow: "#6b3a00" },
	Dusk: { light: "255 240 200", arrow: "#6b1d2a" },
	Night: { light: "170 205 255", arrow: "#ffffff" },
}

// In the order of a turn around the island: one lights up after the other.
const EDGES = [
	{ edge: "left", wait: "0s" },
	{ edge: "top", wait: "0.25s" },
	{ edge: "right", wait: "0.5s" },
	{ edge: "bottom", wait: "0.75s" },
] as const

// A soft light with an arrow on each edge that a tap can use (plan 006, D7 and D8). It only shows
// what the words of the hint say, so screen readers skip it, and clicks go through it.
export function EdgeHalo({ theme }: { theme: Theme }) {
	const { light, arrow } = COLOURS[theme]
	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute inset-0"
			style={{
				"--light": `rgb(${light} / 0.85), rgb(${light} / 0.4) 40%, rgb(${light} / 0) 100%`,
				"--arrow": arrow,
			}}
		>
			{EDGES.map(({ edge, wait }) => (
				<div
					key={edge}
					data-edge={edge}
					className={`${styles.halo} ${styles[edge]}`}
					style={{ "--wait": wait }}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true" className={styles.arrow}>
						<path d="M15 5l-7 7 7 7" />
					</svg>
				</div>
			))}
		</div>
	)
}
