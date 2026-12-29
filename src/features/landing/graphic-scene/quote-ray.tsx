// Shows where the words stand over the sea: straight down from their lower edge, to a ring on the
// water. The island and the waves hide it as they would hide a real one. Only the panel of settings
// shows it (plan 005, D5).
export function QuoteRay({
	x,
	z,
	top,
	width,
}: {
	x: number
	z: number
	top: number
	// That of the words: the ray looks as thin beside them at any distance.
	width: number
}) {
	return (
		<group position={[x, 0, z]}>
			{top > 0 && (
				<mesh position={[0, top / 2, 0]}>
					<cylinderGeometry args={[width / 210, width / 210, top, 6]} />
					<meshBasicMaterial color="#ff1f1f" />
				</mesh>
			)}
			<mesh position={[0, 1.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
				<ringGeometry args={[width / 10.5, width / 7, 40]} />
				<meshBasicMaterial color="#ff1f1f" />
			</mesh>
		</group>
	)
}
