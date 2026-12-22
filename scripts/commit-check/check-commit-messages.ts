export type Commit = { sha: string; message: string }

export type CommitMessageError =
	| { kind: "invalid-header"; sha: string; header: string }
	| {
			kind: "missing-scope"
			sha: string
			header: string
			expectedScope: string
	  }
	| { kind: "wrong-scope"; sha: string; header: string; expectedScope: string }
	| { kind: "task-scope-off-task-branch"; sha: string; header: string }
	| { kind: "code-off-task-branch"; sha: string; header: string }

// G2: the seven allowed types, an optional NNN-Tn scope, an optional breaking change marker.
const HEADER =
	/^(feat|fix|test|refactor|docs|chore|ci)(?:\((\d{3}-T\d+)\))?!?: \S.*$/

// W6: NNN-short-name/Tn-description.
const TASK_BRANCH = /^(\d{3})-[a-z0-9-]+\/(T\d+)-/

const TYPES_REQUIRING_A_TASK_SCOPE = new Set(["feat", "fix", "test"])

// W7: no code without a task.
const CODE_TYPES = new Set(["feat", "fix"])

export function checkCommitMessages(
	branch: string,
	commits: readonly Commit[],
): CommitMessageError[] {
	const expectedScope = taskScopeOf(branch)
	return commits.flatMap((commit) => {
		const error = checkCommit(commit, expectedScope)
		return error === undefined ? [] : [error]
	})
}

function taskScopeOf(branch: string): string | undefined {
	const [, spec, task] = TASK_BRANCH.exec(branch) ?? []
	if (spec === undefined || task === undefined) {
		return undefined
	}
	return `${spec}-${task}`
}

function checkCommit(
	{ sha, message }: Commit,
	expectedScope: string | undefined,
): CommitMessageError | undefined {
	const header = message.split("\n", 1)[0] ?? ""
	const [, type, scope] = HEADER.exec(header) ?? []
	if (type === undefined) {
		return { kind: "invalid-header", sha, header }
	}

	if (expectedScope === undefined) {
		if (scope !== undefined) {
			return { kind: "task-scope-off-task-branch", sha, header }
		}
		if (CODE_TYPES.has(type)) {
			return { kind: "code-off-task-branch", sha, header }
		}
		return undefined
	}

	if (scope === undefined) {
		return TYPES_REQUIRING_A_TASK_SCOPE.has(type)
			? { kind: "missing-scope", sha, header, expectedScope }
			: undefined
	}
	if (scope !== expectedScope) {
		return { kind: "wrong-scope", sha, header, expectedScope }
	}
	return undefined
}

export function formatError(error: CommitMessageError): string {
	const where = `${error.sha.slice(0, 7)} "${error.header}"`
	switch (error.kind) {
		case "invalid-header":
			return `${where}: the header must be "type(NNN-Tn): description" or "type: description", with type one of feat, fix, test, refactor, docs, chore, ci (G2).`
		case "missing-scope":
			return `${where}: feat, fix and test commits on this task branch need the scope (${error.expectedScope}) (W6).`
		case "wrong-scope":
			return `${where}: the scope must be ${error.expectedScope}, the task of this branch (W6).`
		case "task-scope-off-task-branch":
			return `${where}: a task scope is only allowed on that task's branch, NNN-short-name/Tn-description (W6).`
		case "code-off-task-branch":
			return `${where}: feat and fix commits belong on a task branch; there is no code without a task (W7).`
	}
}
