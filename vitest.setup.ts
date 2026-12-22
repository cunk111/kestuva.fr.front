// jsdom has no AnimationEvent, so React would listen to the prefixed webkitAnimationEnd and miss
// fireEvent.animationEnd. Defining it before React loads makes React use the standard event name.
if (typeof window !== "undefined" && !("AnimationEvent" in window)) {
	Object.defineProperty(window, "AnimationEvent", {
		value: class AnimationEvent extends Event {},
	})
}
