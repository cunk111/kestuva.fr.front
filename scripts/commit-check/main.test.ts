import { describe, expect, it } from "vitest"
import { readCommits, requireEnv, run } from "./main"

describe("readCommits", () => {
	it("asks git for the range, oldest first, and splits sha and message", () => {
		const calls: (readonly string[])[] = []
		const commits = readCommits("base..head", (args) => {
			calls.push(args)
			return "aaa\x1ffeat(001-T2): one\n\nBody.\n\x1e\nbbb\x1fdocs: two\n\x1e\n"
		})

		expect(calls).toEqual([
			["log", "--reverse", "--format=%H\x1f%B\x1e", "base..head"],
		])
		expect(commits).toEqual([
			{ sha: "aaa", message: "feat(001-T2): one\n\nBody." },
			{ sha: "bbb", message: "docs: two" },
		])
	})

	it("returns no commit for an empty range", () => {
		expect(readCommits("head..head", () => "")).toEqual([])
	})
})

describe("run", () => {
	const branch = "001-island-landing-page/T2-ci"

	it("returns 0 and reports success when every message is valid", () => {
		const lines: string[] = []
		const code = run(
			branch,
			[{ sha: "aaa1111", message: "feat(001-T2): add CI" }],
			(line) => lines.push(line),
		)

		expect(code).toBe(0)
		expect(lines).toEqual([
			"1 commit message(s) checked on 001-island-landing-page/T2-ci: all valid.",
		])
	})

	it("returns 1 and explains each invalid message", () => {
		const lines: string[] = []
		const code = run(
			"chore/update-biome",
			[
				{ sha: "aaa1111222", message: "Added stuff" },
				{ sha: "bbb2222333", message: "test: fine" },
				{ sha: "ccc3333444", message: "feat(001-T2): add CI" },
				{ sha: "ddd4444555", message: "fix: patch" },
			],
			(line) => lines.push(line),
		)

		expect(code).toBe(1)
		expect(lines).toEqual([
			'aaa1111 "Added stuff": the header must be "type(NNN-Tn): description" or "type: description", with type one of feat, fix, test, refactor, docs, chore, ci (G2).',
			'ccc3333 "feat(001-T2): add CI": a task scope is only allowed on that task\'s branch, NNN-short-name/Tn-description (W6).',
			'ddd4444 "fix: patch": feat and fix commits belong on a task branch; there is no code without a task (W7).',
			"3 of 4 commit message(s) invalid on chore/update-biome.",
		])
	})

	it("explains a missing or wrong scope on a task branch", () => {
		const lines: string[] = []
		run(
			branch,
			[
				{ sha: "aaa1111", message: "test: no scope" },
				{ sha: "bbb2222", message: "feat(001-T3): other task" },
			],
			(line) => lines.push(line),
		)

		expect(lines.slice(0, 2)).toEqual([
			'aaa1111 "test: no scope": feat, fix and test commits on this task branch need the scope (001-T2) (W6).',
			'bbb2222 "feat(001-T3): other task": the scope must be 001-T2, the task of this branch (W6).',
		])
	})
})

describe("requireEnv", () => {
	it("returns a set variable", () => {
		expect(requireEnv({ BRANCH: "main" }, "BRANCH")).toBe("main")
	})

	it.each([{}, { BRANCH: "" }])(
		"throws when the variable is missing or empty",
		(env) => {
			expect(() => requireEnv(env, "BRANCH")).toThrow(
				"Missing environment variable BRANCH.",
			)
		},
	)
})
