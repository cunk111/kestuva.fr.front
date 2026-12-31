// Whether to show a scene in three dimensions or its still picture, decided before downloading the scene:
// three.js is heavy, and useless to those who will not see it.
export function canShowScene() {
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
		return false
	}
	const context = document.createElement("canvas").getContext("webgl2")
	// Browsers allow only a few contexts at once: this one is given back for the scene to use.
	context?.getExtension("WEBGL_lose_context")?.loseContext()
	return context !== null
}
