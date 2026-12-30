# kestuva.fr.front

@../kestuva.fr.specs/CONSTITUTION.md
@../kestuva.fr.specs/GLOSSARY.md

The specs, plans, tasks, ADRs and API contract live in `../kestuva.fr.specs`, cloned next to this repo (AM3).

## Stack

Next.js 16 on Bun 1, TypeScript 7 strict, Tailwind CSS 4, shadcn/ui, Biome 2, Vitest 5.

## Commands

- `bun install`: install dependencies from `bun.lock`.
- `bun run dev`: start the development server.
- `bun run lint`: Biome format and lint check.
- `bun run typecheck`: TypeScript check.
- `bun run test`: Vitest.
- `bun run build`: production build.

## Rules

- Put every text of the site in `messages/en.json`, not in a component (ADR 0009).
- Read only the spec, plan and task you are working on, in `../kestuva.fr.specs/specs/`.
- Do not start subagents without Tom's approval.
