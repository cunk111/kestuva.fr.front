import { describe, expect, it } from "vitest"
import { checkCommitMessages } from "./check-commit-messages"

const TASK_BRANCH = "001-island-landing-page/T2-ci"
const OTHER_BRANCH = "chore/update-biome"

function commit(message: string, sha = "abc1234") {
	return { sha, message }
}

describe("checkCommitMessages", () => {
	describe("on a task branch", () => {
		it("accepts a commit scoped to the branch's task", () => {
			expect(
				checkCommitMessages(TASK_BRANCH, [
					commit("feat(001-T2): add CI workflow"),
				]),
			).toEqual([])
		})

		it("rejects a commit scoped to another task", () => {
			expect(
				checkCommitMessages(TASK_BRANCH, [
					commit("feat(001-T3): add CI workflow"),
				]),
			).toEqual([
				{
					kind: "wrong-scope",
					sha: "abc1234",
					header: "feat(001-T3): add CI workflow",
					expectedScope: "001-T2",
				},
			])
		})

		it.each(["feat", "fix", "test"])(
			"rejects a %s commit without a scope",
			(type) => {
				expect(
					checkCommitMessages(TASK_BRANCH, [commit(`${type}: do something`)]),
				).toEqual([
					{
						kind: "missing-scope",
						sha: "abc1234",
						header: `${type}: do something`,
						expectedScope: "001-T2",
					},
				])
			},
		)

		it.each(["refactor", "docs", "chore", "ci"])(
			"accepts a %s commit without a scope",
			(type) => {
				expect(
					checkCommitMessages(TASK_BRANCH, [commit(`${type}: do something`)]),
				).toEqual([])
			},
		)

		it("accepts a breaking change marker", () => {
			expect(
				checkCommitMessages(TASK_BRANCH, [
					commit("feat(001-T2)!: drop the old format"),
				]),
			).toEqual([])
		})
	})

	describe("on any other branch", () => {
		it("accepts chore, docs, ci, refactor and test commits without a scope", () => {
			expect(
				checkCommitMessages(OTHER_BRANCH, [
					commit("chore: update Biome"),
					commit("docs: fix a typo"),
					commit("ci: cache dependencies"),
					commit("refactor: rename a variable"),
					commit("test: cover an edge case"),
				]),
			).toEqual([])
		})

		it("rejects a task scope", () => {
			expect(
				checkCommitMessages(OTHER_BRANCH, [commit("chore(001-T2): update")]),
			).toEqual([
				{
					kind: "task-scope-off-task-branch",
					sha: "abc1234",
					header: "chore(001-T2): update",
				},
			])
		})

		it.each(["feat", "fix"])("rejects a %s commit (W7)", (type) => {
			expect(
				checkCommitMessages(OTHER_BRANCH, [
					commit(`${type}: change behaviour`),
				]),
			).toEqual([
				{
					kind: "code-off-task-branch",
					sha: "abc1234",
					header: `${type}: change behaviour`,
				},
			])
		})
	})

	describe("header format (G2)", () => {
		it.each([
			"Added stuff",
			"feat add CI",
			"feature(001-T2): add CI",
			"build: add CI",
			"feat(deps): add CI",
			"feat(001-T2):add CI",
			"feat(001-T2): ",
		])("rejects %j", (header) => {
			expect(checkCommitMessages(TASK_BRANCH, [commit(header)])).toEqual([
				{ kind: "invalid-header", sha: "abc1234", header },
			])
		})

		it("checks only the first line of the message", () => {
			expect(
				checkCommitMessages(TASK_BRANCH, [
					commit(
						"feat(001-T2): add CI workflow\n\nBody text.\n\nCo-Authored-By: Someone <someone@example.com>",
					),
				]),
			).toEqual([])
		})

		it("reports every failing commit, in order", () => {
			expect(
				checkCommitMessages(TASK_BRANCH, [
					commit("Added stuff", "aaa1111"),
					commit("feat(001-T2): fine", "bbb2222"),
					commit("WIP", "ccc3333"),
				]),
			).toEqual([
				{ kind: "invalid-header", sha: "aaa1111", header: "Added stuff" },
				{ kind: "invalid-header", sha: "ccc3333", header: "WIP" },
			])
		})
	})
})
