#!/usr/bin/env bash
# Lädt das offizielle Postgres-Image aus der ersten Quelle, die antwortet, und
# startet es. Beim Laden gibt es mehrere Runden, beim Start keinen zweiten
# Versuch: Scheitert der Start, soll das auffallen.
set -euo pipefail

: "${PG_NAME:?PG_NAME fehlt}"
BEHAELTER=ci-postgres
RUNDEN=4
PAUSE="${PG_PAUSE:-15}"

# Dreimal dasselbe Image: Die Spiegel von AWS und Google geben die offiziellen
# Images von Docker Hub unverändert weiter.
QUELLEN=(
  public.ecr.aws/docker/library/postgres:16-alpine
  mirror.gcr.io/library/postgres:16-alpine
  docker.io/library/postgres:16-alpine
)

# Ohne die auf der Maschine hinterlegten Zugangsdaten, siehe ../docker-hub-anonym.
DOCKER_CONFIG="$(mktemp -d)"
export DOCKER_CONFIG

lade() {
  local runde quelle
  for ((runde = 1; runde <= RUNDEN; runde++)); do
    for quelle in "${QUELLEN[@]}"; do
      echo "Runde $runde: $quelle" >&2
      if timeout 120 docker pull --quiet "$quelle" >&2; then
        echo "$quelle"
        return 0
      fi
    done
    if ((runde < RUNDEN)); then
      echo "Keine Quelle hat geliefert, neuer Versuch in $((runde * PAUSE)) s" >&2
      sleep "$((runde * PAUSE))"
    fi
  done
  return 1
}

if ! image="$(lade)"; then
  echo "::error::Das Postgres-Image ließ sich aus keiner der ${#QUELLEN[@]} Quellen laden. Das ist kein Fehler im Code, bitte den Job neu starten."
  exit 1
fi

docker run --detach --name "$BEHAELTER" --publish 5432:5432 \
  --env POSTGRES_USER="$PG_NAME" \
  --env POSTGRES_PASSWORD="$PG_NAME" \
  --env POSTGRES_DB="$PG_NAME" \
  "$image" >/dev/null

# Über TCP fragen: Während der Einrichtung läuft ein vorläufiger Server, der nur
# am Socket lauscht. `pg_isready` ohne `-h` hielte ihn schon für bereit.
for _ in $(seq 1 60); do
  if docker exec "$BEHAELTER" pg_isready --quiet -h 127.0.0.1 -U "$PG_NAME" -d "$PG_NAME"; then
    echo "Postgres ist bereit ($image)"
    exit 0
  fi
  sleep 1
done

echo "::error::Postgres wurde in 60 s nicht bereit."
docker logs "$BEHAELTER" || true
exit 1
