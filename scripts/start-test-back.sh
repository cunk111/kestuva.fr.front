#!/usr/bin/env bash
# Runs the image of the back and an empty database for the end-to-end tests, until it is stopped.
# Playwright starts and stops it (playwright.config.ts). BACK_IMAGE runs another image, such as one built here.
set -euo pipefail

# The commit of the back that these tests were written for: a change over there never breaks them here.
image=${BACK_IMAGE:-ghcr.io/cunk111/kestuva.fr.back:9da642daf4e8d66e45ba78d2255e6798892c51a2}
site=${1:?the address of the site}
port=${2:?the port of the back}
# Absolute: Podman takes a relative path for the name of a volume.
products=$(realpath "$(dirname "$0")/../e2e/products.json")

clean() { podman rm --force kestuva-e2e-back kestuva-e2e-database >/dev/null 2>&1 || true; }
trap clean EXIT
trap 'exit 0' INT TERM
clean

# The containers share the network of the first one, so they reach each other at 127.0.0.1.
podman run --detach --name kestuva-e2e-database --publish "127.0.0.1:$port:4000" \
	--env POSTGRES_USER=kestuva --env POSTGRES_PASSWORD=fictional \
	docker.io/library/postgres:18.7-alpine >/dev/null
# On 127.0.0.1: while it creates the database, PostgreSQL answers on its socket only.
for _ in {1..30}; do
	podman exec kestuva-e2e-database pg_isready --quiet --host 127.0.0.1 && break
	sleep 1
done

settings=(
	--network container:kestuva-e2e-database
	# "production" refuses a site without https.
	--env NODE_ENV=development
	--env "SITE_URL=$site"
	--env DATABASE_URL=postgres://kestuva:fictional@127.0.0.1/kestuva
	--env AUTH_SECRET=a-fictional-secret-for-these-tests-only
	--env "DEMO_USER_NAME=Robinson Crusoe"
	--env DEMO_USER_EMAIL=demo@example.com
	--env DEMO_USER_PASSWORD=a-fictional-password
)
podman run --rm "${settings[@]}" "$image" dist/commands/migrate-database.js
podman run --rm "${settings[@]}" "$image" dist/commands/save-demo-user.js
# Products of their own: adding one to the site never breaks these tests. ":Z" is for a computer with SELinux.
podman run --rm "${settings[@]}" --volume "$products:/products.json:ro,Z" \
	"$image" dist/commands/save-products.js /products.json
podman run --detach --name kestuva-e2e-back "${settings[@]}" "$image" >/dev/null

# In the background, so that this script hears Playwright asking it to stop.
podman wait kestuva-e2e-back >/dev/null &
wait $!
podman logs kestuva-e2e-back >&2
echo "The back has stopped." >&2
exit 1
