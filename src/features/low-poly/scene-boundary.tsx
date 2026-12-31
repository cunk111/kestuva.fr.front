import { Component, type ReactNode } from "react"

type SceneBoundaryProps = {
	onFail: () => void
	children: ReactNode
}

// Catches a scene that cannot start, or whose code cannot be downloaded (AC4.3). React offers this
// to classes only.
export class SceneBoundary extends Component<
	SceneBoundaryProps,
	{ hasFailed: boolean }
> {
	override state = { hasFailed: false }

	static getDerivedStateFromError() {
		return { hasFailed: true }
	}

	override componentDidCatch() {
		this.props.onFail()
	}

	override render() {
		return this.state.hasFailed ? null : this.props.children
	}
}
