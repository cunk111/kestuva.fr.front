import styles from "./edge-halo.module.css"
import type { Theme } from "./theme/theme"

// A trial for Tom: a light on each edge instead of the words of the hint.
//   /            the light alone
//   /?arrows     the light, with a small arrow in it
// It plays at each visit, to be easy to judge.

const LIGHT: Readonly<Record<Theme, { rgb: string; ink: string }>> = {
	Day: { rgb: "255 216 128", ink: "#6b3a00" },
	Dusk: { rgb: "255 240 200", ink: "#6b1d2a" },
	Night: { rgb: "170 205 255", ink: "#ffffff" },
}

const EDGES = [
	{ edge: "left", wait: "0.3s" },
	{ edge: "top", wait: "0.6s" },
	{ edge: "right", wait: "0.9s" },
	{ edge: "bottom", wait: "1.2s" },
] as const

export function EdgeHalo({ theme }: { theme: Theme }) {
	const { rgb, ink } = LIGHT[theme]
	const hasArrows = new URLSearchParams(window.location.search).has("arrows")
	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute inset-0"
			style={{
				"--light": `rgb(${rgb} / 0.85), rgb(${rgb} / 0.4) 40%, rgb(${rgb} / 0) 100%`,
				"--ink": ink,
			}}
		>
			{EDGES.map(({ edge, wait }) => (
				<div
					key={edge}
					className={`${styles.halo} ${styles[edge]}`}
					style={{ "--wait": wait }}
				>
					{hasArrows && (
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.5"
							strokeLinecap="round"
							strokeLinejoin="round"
							aria-hidden="true"
							className={styles.arrow}
						>
							<path d="M15 5l-7 7 7 7" />
						</svg>
					)}
				</div>
			))}
		</div>
	)
}
