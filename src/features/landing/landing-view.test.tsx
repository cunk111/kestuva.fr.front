// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react"
import { Activity, type ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ThemeProvider } from "@/features/theme/theme-provider"
import { render as renderWithTexts } from "@/i18n/testing/render"
import { LandingView } from "./landing-view"
import type { QuoteSettings } from "./quote/quote-settings"
import { QUOTE_LINES } from "./quote/quote-words"

// jsdom has no WebGL: a stand-in replaces the scene and lets the test say when it is ready.
const scene = vi.hoisted(() => ({
	onReady: () => {},
	onMove: () => {},
	onTravel: (_framing: number) => {},
	fails: false,
}))
// What the device can do is tested in scene-support.test.ts.
const device = vi.hoisted(() => ({ canShowScene: true, isTall: false }))
vi.mock("@/features/low-poly/scene-support", () => ({
	canShowScene: () => device.canShowScene,
}))
// The address decides what is over the scene.
const address = vi.hoisted(() => ({ path: "/" }))
vi.mock("next/navigation", () => ({
	usePathname: () => address.path,
	useRouter: () => ({ back: () => {}, replace: () => {} }),
}))
const session = vi.hoisted(() => ({
	user: null as { name: string } | null,
	setUser: () => {},
}))
vi.mock("@/features/session/session-provider", () => ({
	useSession: () => session,
}))
// It cannot measure letters either: the first line says what it was asked to measure.
vi.mock("./quote/trial-writing", async (importOriginal) => ({
	...(await importOriginal<typeof import("./quote/trial-writing")>()),
	measureWriting: async ({ font, stretch, isLowerCase }: QuoteSettings) => ({
		fontFamily: "trial",
		lines: {
			...QUOTE_LINES,
			first: {
				...QUOTE_LINES.first,
				text: `font ${font}, ${stretch} %, ${isLowerCase ? "lower" : "upper"} case`,
			},
		},
	}),
}))
// Neither does jsdom have a shape of screen: see use-tall-screen.test.tsx.
vi.mock("./use-tall-screen", () => ({ useTallScreen: () => device.isTall }))
vi.mock("./graphic-scene/graphic-scene", () => ({
	GraphicScene: (props: {
		theme?: string
		isPaused?: boolean
		steps?: number
		tilts?: number
		isAtPorthole?: boolean
		isTravelling?: boolean
		isEntering?: boolean
		cloud?: object
		startingAngle?: number
		showsQuote?: boolean
		quoteSettings?: object
		quoteWriting?: { lines: object }
		onReady: () => void
		onMove?: () => void
		onTravel?: (framing: number) => void
	}) => {
		if (scene.fails) {
			throw new Error("The scene cannot start.")
		}
		scene.onReady = props.onReady
		scene.onMove = props.onMove ?? (() => {})
		scene.onTravel = props.onTravel ?? (() => {})
		return (
			<canvas
				data-testid="scene"
				data-theme={props.theme}
				data-paused={props.isPaused}
				data-steps={props.steps}
				data-tilts={props.tilts}
				data-porthole={props.isAtPorthole}
				data-travelling={props.isTravelling}
				data-entering={props.isEntering}
				data-quote={props.showsQuote}
				data-settings={JSON.stringify(props.quoteSettings)}
				data-lines={JSON.stringify(props.quoteWriting?.lines)}
				data-cloud={JSON.stringify(props.cloud)}
				data-angle={props.startingAngle}
			/>
		)
	},
}))

// With the Theme of the site, as the root layout gives it.
function render(page: ReactNode) {
	const view = renderWithTexts(<ThemeProvider>{page}</ThemeProvider>)
	return {
		...view,
		rerender: (next: ReactNode) =>
			view.rerender(<ThemeProvider>{next}</ThemeProvider>),
	}
}

// Next.js keeps the island like this while another page is open.
const Island = ({ isShown }: { isShown: boolean }) => (
	<Activity mode={isShown ? "visible" : "hidden"}>
		<LandingView />
	</Activity>
)

function openAt(now: string, timeZone: string) {
	vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) })
	const options = new Intl.DateTimeFormat().resolvedOptions()
	vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
		...options,
		timeZone,
	})
}

describe("LandingView", () => {
	afterEach(() => {
		cleanup()
		scene.fails = false
		device.canShowScene = true
		device.isTall = false
		address.path = "/"
		session.user = null
		localStorage.clear()
		vi.useRealTimers()
		vi.restoreAllMocks()
		vi.unstubAllEnvs()
	})

	it("shows only the spinner until the Graphic Scene is ready (AC4.1)", async () => {
		render(<LandingView />)
		await screen.findByTestId("scene")

		expect(screen.queryByRole("status", { name: "Loading" })).not.toBeNull()
		expect(screen.queryByRole("img")).toBeNull()
	})

	it("replaces the spinner with the described Graphic Scene (AC4.2, AC5.4)", async () => {
		render(<LandingView />)
		await screen.findByTestId("scene")

		act(() => scene.onReady())

		expect(screen.queryByRole("status")).toBeNull()
		expect(screen.queryByRole("img", { name: /island/i })).not.toBeNull()
	})

	it("shows the Quote over the scene of a tall screen, inside its description (spec 005, AC1.1, AC3.1)", async () => {
		device.isTall = true
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())

		expect(canvas.dataset.quote).toBe("false")
		const lines = ["NO MAN", "is an island", "— John Donne"]
		const described = screen.getByRole("img", { name: /island/i })
		expect(
			lines.filter((line) => described.textContent?.includes(line)),
		).toEqual(lines)
	})

	it("has the Quote in the scene of a wide screen, and not as text (spec 005, AC1.1, AC3.3)", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())

		expect(screen.queryByText("NO MAN")).toBeNull()
		expect(canvas.dataset.quote).toBe("true")
	})

	it.each([
		{ theme: "Day", now: "2026-06-21T12:00:00+02:00", says: /by day/i },
		{ theme: "Dusk", now: "2026-06-21T22:10:00+02:00", says: /at dusk/i },
		{ theme: "Night", now: "2026-06-21T23:30:00+02:00", says: /at night/i },
	])(
		"opens in the $theme Theme and says so (AC2.1, AC2.2, AC2.9, AC5.4)",
		async ({ theme, now, says }) => {
			openAt(now, "Europe/Paris")
			render(<LandingView />)
			const canvas = await screen.findByTestId("scene")
			act(() => scene.onReady())

			expect(canvas.dataset.theme).toBe(theme)
			expect(screen.queryByRole("img", { name: says })).not.toBeNull()
		},
	)

	it("keeps its Theme when the sun rises while it is open (AC2.5)", async () => {
		openAt("2026-06-21T23:30:00+02:00", "Europe/Paris")
		const { rerender } = render(<LandingView />)
		const canvas = await screen.findByTestId("scene")

		vi.setSystemTime(new Date("2026-06-22T12:00:00+02:00"))
		rerender(<LandingView />)

		expect(canvas.dataset.theme).toBe("Night")
	})

	it("switches from Day to Dusk with the Theme toggle, and checks Dusk (AC3.2, AC3.3)", async () => {
		openAt("2026-06-21T12:00:00+02:00", "Europe/Paris")
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())

		fireEvent.click(screen.getByRole("radio", { name: "Dusk" }))

		expect(canvas.dataset.theme).toBe("Dusk")
		expect(screen.queryByRole("img", { name: /at dusk/i })).not.toBeNull()
		expect(
			screen.getByRole("radio", { name: "Dusk", checked: true }),
		).not.toBeNull()
	})

	it("keeps the Theme chosen by hand while another page is open (spec 010, AC1.4)", async () => {
		openAt("2026-06-21T12:00:00+02:00", "Europe/Paris")
		const { rerender } = render(<Island isShown />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())
		fireEvent.click(screen.getByRole("radio", { name: "Night" }))

		rerender(<Island isShown={false} />)
		rerender(<Island isShown />)

		expect(canvas.dataset.theme).toBe("Night")
		expect(
			screen.getByRole("radio", { name: "Night", checked: true }),
		).not.toBeNull()
	})

	it("is the same island after another page: same cloud, same way to look (spec 010, AC1.4)", async () => {
		openAt("2026-06-21T12:00:00+02:00", "Europe/Paris")
		const { rerender } = render(<Island isShown />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())
		const { cloud, angle } = canvas.dataset
		expect(angle).toBeDefined()
		fireEvent.click(screen.getByRole("radio", { name: "Night" }))

		rerender(<Island isShown={false} />)
		vi.setSystemTime(new Date("2026-06-21T18:00:00+02:00"))
		rerender(<Island isShown />)

		expect(canvas.dataset.cloud).toBe(cloud)
		expect(canvas.dataset.angle).toBe(angle)
	})

	it("does not try again, after another page, a scene that failed to start (AC4.3)", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {})
		scene.fails = true
		const { rerender } = render(<Island isShown />)
		await screen.findByRole("img", { name: /island/i })
		scene.fails = false

		rerender(<Island isShown={false} />)
		rerender(<Island isShown />)

		expect(screen.queryByTestId("scene")).toBeNull()
		expect(screen.queryByRole("img", { name: /island/i })).not.toBeNull()
	})

	it("draws a cloud once, and keeps it when the Theme changes (spec 003, AC4.2)", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())
		const { cloud } = canvas.dataset
		expect(cloud).toBeDefined()

		for (const name of ["Dusk", "Night", "Day"]) {
			fireEvent.click(screen.getByRole("radio", { name }))
			expect(canvas.dataset.cloud).toBe(cloud)
		}
	})

	it("draws another cloud at the next opening (spec 003, AC4.2)", async () => {
		render(<LandingView />)
		const { cloud } = (await screen.findByTestId("scene")).dataset
		cleanup()

		render(<LandingView />)
		expect((await screen.findByTestId("scene")).dataset.cloud).not.toBe(cloud)
	})

	it("pauses the Graphic Scene with the Pause toggle, then starts it again (AC5.6, AC5.7)", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())
		const toggle = screen.getByRole("button", { name: "Pause animation" })
		expect(canvas.dataset.paused).toBe("false")

		fireEvent.click(toggle)
		expect(toggle.getAttribute("aria-pressed")).toBe("true")
		expect(canvas.dataset.paused).toBe("true")

		fireEvent.click(toggle)
		expect(toggle.getAttribute("aria-pressed")).toBe("false")
		expect(canvas.dataset.paused).toBe("false")
	})

	it("turns and tilts the view with the arrow keys, once there is a view to move (AC2.1, AC2.2)", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		const press = (key: string) => {
			fireEvent.keyDown(document.body, { key })
			return [canvas.dataset.steps, canvas.dataset.tilts]
		}
		expect(press("ArrowRight")).toEqual(["0", "0"])

		act(() => scene.onReady())
		expect(press("ArrowRight")).toEqual(["1", "0"])
		expect(press("ArrowRight")).toEqual(["2", "0"])
		expect(press("ArrowLeft")).toEqual(["1", "0"])
		expect(press("ArrowUp")).toEqual(["1", "1"])
		expect(press("ArrowDown")).toEqual(["1", "0"])
	})

	it("is one stop of the Tab key, which announces the arrow keys, then the island (AC2.5, AC2.6)", async () => {
		render(<LandingView />)
		await screen.findByTestId("scene")
		expect(screen.queryByRole("application")).toBeNull()

		act(() => scene.onReady())

		const view = screen.queryByRole("application", { name: /arrow keys/i })
		expect(view?.tabIndex).toBe(0)
		expect(
			view?.contains(screen.getByRole("img", { name: /pirate island/i })),
		).toBe(true)
	})

	it("has no button to turn or tilt the view (spec 006, AC1.1)", async () => {
		render(<LandingView />)
		await screen.findByTestId("scene")
		act(() => scene.onReady())

		expect(
			screen
				.getAllByRole("button")
				.map((button) => button.ariaLabel)
				.toSorted(),
		).toEqual(["Menu", "Pause animation"])
	})

	describe("at the address of the sign-in", () => {
		async function openThenGoToSignIn() {
			const { rerender } = render(<LandingView />)
			const canvas = await screen.findByTestId("scene")
			act(() => scene.onReady())
			const goTo = (path: string) => {
				address.path = path
				rerender(<LandingView />)
			}
			return { canvas, goTo }
		}

		it("has the form over the same scene, and none of the controls (spec 007, AC2.5, AC2.6)", async () => {
			const { canvas, goTo } = await openThenGoToSignIn()
			expect(screen.queryByRole("heading", { level: 1 })).toBeNull()

			goTo("/sign-in")

			expect(screen.queryByRole("heading", { level: 1 })).not.toBeNull()
			expect(screen.getByTestId("scene")).toBe(canvas)
			expect(screen.queryByRole("radiogroup")).toBeNull()
			expect(
				screen.queryByRole("button", { name: "Pause animation" }),
			).toBeNull()
			expect(screen.queryByText(/to look around/i)).toBeNull()
			expect(canvas.dataset.quote).toBe("false")
		})

		it("has no Quote over the scene of a tall screen either (spec 007, AC2.5)", async () => {
			device.isTall = true
			const { goTo } = await openThenGoToSignIn()
			expect(screen.queryByText("NO MAN")).not.toBeNull()

			goTo("/sign-in")

			expect(screen.queryByText("NO MAN")).toBeNull()
		})

		it("does not let the arrow keys move the view (spec 007, AC2.5)", async () => {
			const { canvas, goTo } = await openThenGoToSignIn()
			goTo("/sign-in")

			fireEvent.keyDown(document.body, { key: "ArrowRight" })

			expect(canvas.dataset.steps).toBe("0")
			expect(screen.queryByRole("application")).toBeNull()
		})

		it("gives the Theme and the pause back as they were (spec 007, AC4.2)", async () => {
			const { canvas, goTo } = await openThenGoToSignIn()
			fireEvent.click(screen.getByRole("radio", { name: "Dusk" }))
			fireEvent.click(screen.getByRole("button", { name: "Pause animation" }))

			goTo("/sign-in")
			expect(screen.queryByRole("radiogroup")).toBeNull()
			goTo("/")

			expect(
				screen.queryByRole("radio", { name: "Dusk", checked: true }),
			).not.toBeNull()
			expect(canvas.dataset.theme).toBe("Dusk")
			expect(canvas.dataset.paused).toBe("true")
		})
	})

	describe("trip to the sign-in and back (spec 007)", () => {
		const phase = () =>
			document.querySelector<HTMLElement>("[data-phase]")?.dataset.phase
		const progress = () =>
			document
				.querySelector<HTMLElement>("[data-phase]")
				?.style.getPropertyValue("--journey")

		async function open({ path = "/", isReady = true } = {}) {
			address.path = path
			const { rerender } = render(<LandingView />)
			const canvas = await screen.findByTestId("scene")
			if (isReady) {
				act(() => scene.onReady())
			}
			const goTo = (next: string) => {
				address.path = next
				rerender(<LandingView />)
			}
			return { canvas, goTo }
		}

		it("follows the view there, then shows the form (AC2.1, AC2.2)", async () => {
			const { canvas, goTo } = await open()
			expect(phase()).toBeUndefined()

			goTo("/sign-in")
			expect(phase()).toBe("opening")
			expect(canvas.dataset.travelling).toBe("true")
			act(() => scene.onTravel(0.4))
			expect(progress()).toBe("0.4")
			expect(phase()).toBe("opening")

			act(() => scene.onTravel(1))
			expect(phase()).toBe("open")
		})

		it("gives the controls back at once, and is over when the island is back (AC4.1)", async () => {
			const { goTo } = await open()
			goTo("/sign-in")
			act(() => scene.onTravel(0.4))

			goTo("/")
			expect(phase()).toBe("closing")
			expect(screen.queryByRole("radiogroup")).not.toBeNull()
			act(() => scene.onTravel(0.2))
			expect(phase()).toBe("closing")

			act(() => scene.onTravel(0))
			expect(phase()).toBeUndefined()
		})

		it("comes back through the Porthole for a User who has just signed in, and only for them (spec 009, AC1.7)", async () => {
			const { canvas, goTo } = await open({ path: "/sign-in" })
			goTo("/")
			expect(phase()).toBe("closing")
			expect(canvas.dataset.entering).toBe("false")
			act(() => scene.onTravel(0))

			goTo("/sign-in")
			act(() => scene.onTravel(1))
			session.user = { name: "Ada" }
			goTo("/")

			expect(phase()).toBe("entering")
			expect(canvas.dataset.entering).toBe("true")
			expect(canvas.dataset.travelling).toBe("true")
			act(() => scene.onTravel(0))
			expect(phase()).toBeUndefined()
		})

		it("does not happen when the address is opened directly, but the way back does (AC2.6, AC4.1)", async () => {
			const { canvas, goTo } = await open({ path: "/sign-in" })
			expect(phase()).toBe("open")
			expect(canvas.dataset.travelling).toBe("false")

			goTo("/")
			expect(phase()).toBe("closing")
		})

		it("does not happen while the scene loads (AC5.1)", async () => {
			const { canvas, goTo } = await open({ isReady: false })

			goTo("/sign-in")
			expect(phase()).toBe("open")
			expect(canvas.dataset.travelling).toBe("false")

			goTo("/")
			expect(phase()).toBeUndefined()
		})

		it("gives the focus back to the button of the Menu, but not when the page opens (AC5.2)", async () => {
			const { goTo } = await open()
			const button = () => screen.queryByRole("button", { name: "Menu" })
			expect(button()).not.toBeNull()
			expect(document.activeElement).toBe(document.body)

			goTo("/sign-in")
			expect(button()).toBeNull()
			goTo("/")

			expect(button()).not.toBeNull()
			expect(document.activeElement).toBe(button())
		})
	})

	describe("Porthole of the sign-in (spec 007)", () => {
		// jsdom has no layout: without a size, there is no room for a Porthole.
		beforeEach(() => {
			vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(1440)
			vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(900)
		})

		const pictures = () =>
			screen
				.queryAllByRole("img", { name: /pirate island/i })
				.map((picture) => picture.getAttribute("src"))

		it("shows the island of the scene, which stands still (AC2.3, AC2.5)", async () => {
			const { rerender } = render(<LandingView />)
			const canvas = await screen.findByTestId("scene")
			act(() => scene.onReady())
			expect(canvas.dataset.porthole).toBe("false")

			address.path = "/sign-in"
			rerender(<LandingView />)

			expect(canvas.dataset.porthole).toBe("true")
			// The described scene, and no picture over it.
			expect(pictures()).toEqual([null])
		})

		it("shows the Fallback picture until the scene is ready, without spinner (AC5.1)", async () => {
			openAt("2026-06-21T12:00:00+02:00", "Europe/Paris")
			address.path = "/sign-in"
			render(<LandingView />)
			await screen.findByTestId("scene")

			expect(pictures()).toEqual(["/fallback/day-portrait.webp"])
			expect(screen.queryByRole("status")).toBeNull()

			act(() => scene.onReady())

			expect(pictures()).toEqual([null])
		})

		it("shows only the Fallback picture of the Theme without the scene (AC5.1)", () => {
			openAt("2026-06-21T23:30:00+02:00", "Europe/Paris")
			device.canShowScene = false
			address.path = "/sign-in"
			render(<LandingView />)

			expect(pictures()).toEqual(["/fallback/night-portrait.webp"])
		})
	})

	describe("hint of the first visit", () => {
		const hint = () => screen.queryByText(/near an edge to look around/i)

		it("waits for the Graphic Scene (spec 006, AC3.6)", async () => {
			render(<LandingView />)
			await screen.findByTestId("scene")
			expect(hint()).toBeNull()

			act(() => scene.onReady())
			expect(hint()).not.toBeNull()
		})

		it.each([
			{ way: "a drag or a tap", move: () => scene.onMove() },
			{
				way: "an arrow key that turns it",
				move: () => fireEvent.keyDown(document.body, { key: "ArrowLeft" }),
			},
			{
				way: "an arrow key that tilts it",
				move: () => fireEvent.keyDown(document.body, { key: "ArrowUp" }),
			},
		])(
			"goes away as soon as $way moves the view (spec 006, AC3.6)",
			async ({ move }) => {
				render(<LandingView />)
				await screen.findByTestId("scene")
				act(() => scene.onReady())
				expect(hint()).not.toBeNull()

				act(() => {
					move()
				})

				expect(hint()).toBeNull()
			},
		)

		it("is not shown with the Fallback picture, which does not move", () => {
			device.canShowScene = false
			render(<LandingView />)

			expect(hint()).toBeNull()
		})
	})

	it("shows the Fallback picture, without spinner, on a device that cannot show the scene (AC4.3, AC4.4, AC5.4)", async () => {
		openAt("2026-06-21T23:30:00+02:00", "Europe/Paris")
		device.canShowScene = false
		render(<LandingView />)

		const picture = screen.queryByRole("img", { name: /at night/i })
		expect(picture?.getAttribute("src")).toBe("/fallback/night.webp")
		expect(screen.queryByRole("status")).toBeNull()
		expect(screen.queryByTestId("scene")).toBeNull()
	})

	it("shows the Fallback picture when the scene fails to start (AC4.3)", async () => {
		// React reports the error of the scene to the console as well.
		vi.spyOn(console, "error").mockImplementation(() => {})
		openAt("2026-06-21T12:00:00+02:00", "Europe/Paris")
		scene.fails = true
		render(<LandingView />)

		const picture = await screen
			.findByRole("img", { name: /by day/i })
			.catch(() => null)
		expect(picture?.getAttribute("src")).toBe("/fallback/day.webp")
		expect(screen.queryByRole("status")).toBeNull()
	})

	it("has a Theme toggle and the Menu for the Fallback picture, and nothing that moves the scene (AC4.6, AC5.11, AC6.10)", () => {
		openAt("2026-06-21T12:00:00+02:00", "Europe/Paris")
		device.canShowScene = false
		render(<LandingView />)

		fireEvent.click(screen.getByRole("radio", { name: "Dusk" }))

		const picture = screen.queryByRole("img", { name: /at dusk/i })
		expect(picture?.getAttribute("src")).toBe("/fallback/dusk.webp")
		expect(
			screen.queryAllByRole("button").map((button) => button.ariaLabel),
		).toEqual(["Menu"])
	})

	it("shows the Quote over the Fallback picture of a tall screen, and leaves it to the description (spec 005, AC4.3)", () => {
		device.canShowScene = false
		device.isTall = true
		render(<LandingView />)

		const line = screen.queryByText("NO MAN")
		expect(line).not.toBeNull()
		expect(line?.closest("[aria-hidden=true]")).not.toBeNull()
	})

	it("has no text over the Fallback picture of a wide screen, which shows the Quote itself (spec 005, AC4.3)", () => {
		device.canShowScene = false
		render(<LandingView />)

		expect(screen.queryByRole("img", { name: /island/i })).not.toBeNull()
		expect(screen.queryByText("NO MAN")).toBeNull()
	})

	describe("panel of settings (plan 005, D5)", () => {
		async function openInDevelopment() {
			vi.stubEnv("NODE_ENV", "development")
			render(<LandingView />)
			const canvas = await screen.findByTestId("scene")
			act(() => scene.onReady())
			await screen.findByRole("slider", { name: /^Font/ })
			return {
				settings: () => JSON.parse(canvas.dataset.settings ?? "{}"),
				lines: () => JSON.parse(canvas.dataset.lines ?? "{}"),
				hasQuote: () => canvas.dataset.quote,
			}
		}
		const slider = (name: string) =>
			screen.getByRole<HTMLInputElement>("slider", {
				name: new RegExp(`^${name}`),
			})
		const box = (name: string) =>
			screen.getByRole<HTMLInputElement>("checkbox", { name })

		it("starts from the values that Tom chose on a wide screen", async () => {
			const { settings } = await openInDevelopment()

			expect(settings()).toEqual({
				isLowerCase: false,
				facesCamera: false,
				isHtml: false,
				hasRay: false,
				font: 4,
				size: 150,
				stretch: 120,
				rise: 0,
				distance: 14,
				moveX: -8,
				moveY: -4,
				seaplaneDistance: 22,
				seaplaneHeight: 8,
			})
			expect(slider("Font").getAttribute("aria-valuetext")).toBe(
				"Noto Serif Display Thin",
			)
		})

		it.each([
			["Size", "120", { size: 120 }],
			["Quote distance", "20", { distance: 20 }],
			["Move x", "5", { moveX: 5 }],
			["Move y", "2.5", { moveY: 2.5 }],
			["Seaplane distance", "18", { seaplaneDistance: 18 }],
			["Seaplane height", "10", { seaplaneHeight: 10 }],
		])(
			"gives the scene the value of %s, and changes nothing else",
			async (name, value, change) => {
				const { settings } = await openInDevelopment()
				const chosen = settings()

				fireEvent.change(slider(name), { target: { value } })

				expect(settings()).toEqual({ ...chosen, ...change })
			},
		)

		it.each([
			["Face the camera", { facesCamera: true }],
			["Red ray to the sea", { hasRay: true }],
		])("gives the scene the box %s", async (name, change) => {
			const { settings } = await openInDevelopment()

			fireEvent.click(box(name))

			expect(settings()).toMatchObject(change)
		})

		it("measures the lines again for another typeface, height or case", async () => {
			const { lines } = await openInDevelopment()
			expect(lines()).toEqual(QUOTE_LINES)
			// The panel says 120 %, and so must the lines of the site.
			expect(lines().first.stretch?.times).toBe(1.2)

			fireEvent.change(slider("Font"), { target: { value: "3" } })
			fireEvent.change(slider("No man height"), { target: { value: "150" } })
			fireEvent.click(box("Lowercase"))

			await vi.waitFor(() =>
				expect(lines().first.text).toBe("font 3, 150 %, lower case"),
			)
		})

		it("takes the words out of the scene and writes them on the page, where only the settings of a text are of use", async () => {
			const { hasQuote } = await openInDevelopment()
			expect(slider("Move up").disabled).toBe(true)
			expect(slider("Move x").disabled).toBe(false)

			fireEvent.click(box("HTML overlay"))

			expect(hasQuote()).toBe("false")
			expect(screen.queryByText("NO MAN")).not.toBeNull()
			expect(slider("Move up").disabled).toBe(false)
			for (const name of ["Quote distance", "Move x", "Move y"]) {
				expect(slider(name).disabled).toBe(true)
			}
			for (const name of ["Face the camera", "Red ray to the sea"]) {
				expect(box(name).disabled).toBe(true)
			}
		})

		it("makes the seaplane fly around the words", async () => {
			const { settings } = await openInDevelopment()

			fireEvent.click(
				screen.getByRole("button", { name: "Fly around the quote" }),
			)

			expect(settings()).toMatchObject({
				facesCamera: true,
				distance: 0,
				moveX: 0,
				moveY: 0,
				seaplaneDistance: 12,
				seaplaneHeight: 11.2,
			})
		})

		it("starts from other values on a tall screen, and keeps the changes made to each screen", async () => {
			vi.stubEnv("NODE_ENV", "development")
			const view = render(<LandingView />)
			const canvas = await screen.findByTestId("scene")
			act(() => scene.onReady())
			await screen.findByRole("slider", { name: /^Font/ })
			const settings = () => JSON.parse(canvas.dataset.settings ?? "{}")
			fireEvent.change(slider("Size"), { target: { value: "120" } })

			device.isTall = true
			view.rerender(<LandingView />)
			expect(settings()).toMatchObject({
				isHtml: true,
				rise: 50,
				size: 150,
				seaplaneDistance: 12,
				seaplaneHeight: 7,
			})

			device.isTall = false
			view.rerender(<LandingView />)
			expect(settings()).toMatchObject({ isHtml: false, size: 120 })
		})

		it("is not on the page out of development", async () => {
			render(<LandingView />)
			await screen.findByTestId("scene")
			act(() => scene.onReady())

			expect(screen.queryAllByRole("slider")).toHaveLength(0)
		})
	})
})
