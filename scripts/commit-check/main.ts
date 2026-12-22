import { execFileSync } from "node:child_process"
import {
	type Commit,
	checkCommitMessages,
	formatError,
} from "./check-commit-messages"

type Git = (args: readonly string[]) => string

const FIELD_SEPARATOR = "\x1f"
const RECORD_SEPARATOR = "\x1e"

const runGit: Git = (args) => execFileSync("git", args, { encoding: "utf8" })

export function readCommits(range: string, git: Git = runGit): Commit[] {
	const output = git([
		"log",
		"--reverse",
		`--format=%H${FIELD_SEPARATOR}%B${RECORD_SEPARATOR}`,
		range,
	])
	return output
		.split(RECORD_SEPARATOR)
		.map((record) => record.trim())
		.filter((record) => record !== "")
		.map((record) => {
			const [sha = "", message = ""] = record.split(FIELD_SEPARATOR)
			return { sha, message }
		})
}

export function run(
	branch: string,
	commits: readonly Commit[],
	log: (line: string) => void,
): number {
	const errors = checkCommitMessages(branch, commits)
	for (const error of errors) {
		log(formatError(error))
	}
	log(
		errors.length === 0
			? `${commits.length} commit message(s) checked on ${branch}: all valid.`
			: `${errors.length} of ${commits.length} commit message(s) invalid on ${branch}.`,
	)
	return errors.length === 0 ? 0 : 1
}

export function requireEnv(
	env: Record<string, string | undefined>,
	name: string,
): string {
	const value = env[name]
	if (value === undefined || value === "") {
		throw new Error(`Missing environment variable ${name}.`)
	}
	return value
}

if (import.meta.main) {
	const branch = requireEnv(process.env, "BRANCH")
	const range = `${requireEnv(process.env, "BASE_SHA")}..${requireEnv(process.env, "HEAD_SHA")}`
	process.exit(run(branch, readCommits(range), console.log))
}
