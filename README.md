# Kestuva.fr frontend

The Next.js front of kestuva.fr. Specs, plans, ADRs and the API contract live in [kestuva.fr.specs](https://github.com/cunk111/kestuva.fr.specs).

## Getting started

Requires Bun 1.5 (see `packageManager` in `package.json`).

The API contract is a package on GitHub Packages, which asks for a token even to read, so `bun install` fails without one. On GitHub, create a personal access token (classic) with `read:packages` only. Then add this line to `~/.npmrc`, in your home folder and never in a repository:

```
//npm.pkg.github.com/:_authToken=YOUR_TOKEN
```

```sh
bun install
cp .env.example .env
bun run dev
```

The site then opens on http://localhost:3000. Without [the back](https://github.com/cunk111/kestuva.fr.back), it works as for a Visitor: nobody can sign in, and the Shop says that it does not answer. The browser never calls the back itself: `src/proxy.ts` relays four routes from `/api`.

Other commands: `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build`.

## Texts

Every text of the site is in `messages/en.json`, never in a component: `useTranslations` reads it. The site is only in English, but it is ready for another language (ADR 0009 of the specs). After a change in this file, `bun run typecheck` says which components ask for a text that is not there any more.

Two exceptions: the Quote, which is a quotation, and the panel of settings, which exists in development only.

## End-to-end tests

`bun run test:e2e` builds the site and starts the image of the back, with a database of its own and the Products of `e2e/products.json`, in Podman. On a Mac, start its machine first: `podman machine start`. Reading the image asks for the same token, once:

```sh
podman login ghcr.io --username YOUR_GITHUB_NAME
```

The version of the back is in `scripts/start-test-back.sh`. To try another one, build it in its repository, then run `BACK_IMAGE=kestuva-back:try bun run test:e2e`.

## The objects of the Shop

Each Product of the Shop can have a low-poly object, written in code, which turns on its page. To add one:

1. Write it in a file of its own, in `src/features/shop/objects/`.
2. Add the identifier of the Product to `object-ids.ts`, and the object to `objects.ts`.
3. Run `bun run capture:product-pictures`, which takes its still picture. It needs neither the site nor the back.

A Product without an object shows a wooden crate.

## The image

```sh
podman build --secret id=npmrc,src=$HOME/.npmrc --tag kestuva-front:try --file Containerfile .
```

It needs `BACK_URL` when it runs, not when it is built.
