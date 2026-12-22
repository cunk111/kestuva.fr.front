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

export function checkCommitMessages(
	_branch: string,
	_commits: readonly Commit[],
): CommitMessageError[] {
	return []
}
