#!/usr/bin/env bash
# Startet die Testumgebung des gemeinsamen Kontos und richtet sie so ein wie
# konto.lernpfade.net (konto/einrichtung/einrichten.mjs), dazu Testkonten.
# Danach liegen in $KONTO_E2E_DIR (Rechte 700):
#   <app>.env        AUTH_*-Werte und Schalter `an` je App (aipfad, pythonpfad,
#                    sqlpfad), mit dem Schlüssel der Konto-Ereignisse (E05B)
#   hub.env          dasselbe für den Hub, auch mit dem Schlüssel der Ereignisse
#   testkonten.json  Adressen und Passwörter der Testkonten
#   einrichtung.pem  Schlüssel des befristeten System-Nutzers
# Mit KONTO_E2E_UMFANG=zitadel startet nur ZITADEL (ohne Einrichtung,
# Anmelde-App und Testkonten).
# Aufräumen: docker compose -f konto/pruefung/e2e/compose.yaml down -v
set -euo pipefail

HIER=$(cd "$(dirname "$0")" && pwd)
WURZEL=$(cd "$HIER/../../.." && pwd)
DIR=${KONTO_E2E_DIR:?KONTO_E2E_DIR fehlt (Arbeitsordner für Testgeheimnisse)}
export KONTO_E2E_DIR="$DIR"
COMPOSE=(docker compose -f "$HIER/compose.yaml")

mkdir -p "$DIR/geheim"
chmod 700 "$DIR" "$DIR/geheim"
umask 077

openssl genrsa -out "$DIR/einrichtung.pem" 2048 2>/dev/null
KONTO_E2E_SYSTEMAPIUSERS=$(node -e '
  const pub = require("node:fs").readFileSync(0);
  const rollen = ["SYSTEM_OWNER", "IAM_OWNER", "ORG_OWNER"];
  process.stdout.write(JSON.stringify({ einrichtung: { KeyData: pub.toString("base64"),
    Memberships: [{ MemberType: "System", Roles: rollen }] } }));
' < <(openssl rsa -in "$DIR/einrichtung.pem" -pubout 2>/dev/null))
export KONTO_E2E_SYSTEMAPIUSERS

# Die Image-Spiegel weisen Abrufe kurz ab, wenn mehrere Jobs zugleich laden:
# In der CI (17.12.2026) kam „toomanyrequests: Rate exceeded“ nach unter einer
# Sekunde, der Job brach ab. Darum getrennt vom Start laden und wiederholen.
# Der Start selbst bekommt keinen zweiten Versuch: Scheitert er, soll das
# auffallen. Schon vorhandene Images lädt `--policy missing` nicht neu.
#
# Für Postgres genügt Wiederholen nicht: Am 29.12.2026 lehnte der Spiegel von
# AWS zweimal in einer Stunde alle fünf Versuche ab („Data limit exceeded“).
# Darum gibt es wie in .github/actions/postgres drei Quellen für dasselbe
# offizielle Image. Es bekommt danach den Namen aus compose.yaml.
DB_IMAGE=$("${COMPOSE[@]}" config --images konto-db)
DB_NAME=${DB_IMAGE#public.ecr.aws/docker/}

lade_datenbank() {
  local quelle
  if docker image inspect "$DB_IMAGE" >/dev/null 2>&1; then return 0; fi
  for quelle in "$DB_IMAGE" "mirror.gcr.io/$DB_NAME" "docker.io/$DB_NAME"; do
    echo "   $quelle"
    if docker pull --quiet "$quelle" >/dev/null && docker tag "$quelle" "$DB_IMAGE"; then
      return 0
    fi
  done
  return 1
}

echo "== Images laden"
for versuch in 1 2 3 4 5; do
  if lade_datenbank && "${COMPOSE[@]}" pull --quiet --policy missing konto; then
    break
  fi
  if [ "$versuch" -eq 5 ]; then
    echo "FEHLER: Die Images ließen sich in 5 Versuchen nicht laden. Das ist kein Fehler im Code, bitte den Job neu starten." >&2
    exit 1
  fi
  pause=$((versuch * 15))
  echo "   Versuch $versuch gescheitert, neuer Versuch in $pause s"
  sleep "$pause"
done

echo "== ZITADEL starten"
"${COMPOSE[@]}" up -d --wait --wait-timeout 300 konto-db konto

# `zitadel ready` meldet bereit, bevor das HTTP-Gateway die API erreicht: In der
# CI (02.12.2026) bekam der erste Aufruf 503 „connection refused“, die
# Einrichtung brach ab. Darum warten, bis eine Anfrage über das Gateway
# durchkommt. Jede Antwort unter 500 zählt, auch 401: Dann hat das Gateway
# die API erreicht.
echo "== Warten, bis die API über das Gateway antwortet"
for versuch in $(seq 1 60); do
  status=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080/admin/v1/healthz || true)
  if [ "$status" != "000" ] && [ "$status" -lt 500 ]; then
    echo "   antwortet ($status) nach $versuch Versuch(en)"
    break
  fi
  if [ "$versuch" -eq 60 ]; then
    echo "FEHLER: Die API antwortet nach 120 s nicht über das Gateway (zuletzt $status)." >&2
    exit 1
  fi
  sleep 2
done

# KONTO_E2E_UMFANG=zitadel: nur ZITADEL und der Schlüssel des System-Nutzers,
# etwa für die Probe der Kontoübernahme (konto/pruefung/uebernahme-pruefung.mjs).
if [ "${KONTO_E2E_UMFANG:-alles}" = "zitadel" ]; then
  echo "== Bereit: http://localhost:8080 (nur ZITADEL)"
  exit 0
fi

echo "== Einrichten wie konto.lernpfade.net"
node "$WURZEL/konto/einrichtung/einrichten.mjs" \
  --basis http://localhost:8080 \
  --schluessel "$DIR/einrichtung.pem" \
  --ausgabe "$DIR/geheim" \
  --anwendungen \
  --anwendung-basis aipfad=http://127.0.0.1:3101 \
  --anwendung-basis pythonpfad=http://127.0.0.1:3100 \
  --anwendung-basis sqlpfad=http://127.0.0.1:3100 \
  --anwendung-basis hub=http://127.0.0.1:3210 \
  --rueckkanal-basis aipfad=http://host.docker.internal:3101 \
  --rueckkanal-basis pythonpfad=http://host.docker.internal:3100 \
  --rueckkanal-basis sqlpfad=http://host.docker.internal:3100 \
  --rueckkanal-basis hub=http://host.docker.internal:3210 \
  --ereignisse

node -e '
  const fs = require("node:fs");
  const { ZITADEL_SERVICE_USER_TOKEN } = JSON.parse(fs.readFileSync(process.argv[1] + "/geheim/konto-login.json"));
  fs.writeFileSync(process.argv[1] + "/login.env", `ZITADEL_SERVICE_USER_TOKEN=${ZITADEL_SERVICE_USER_TOKEN}\n`, { mode: 0o600 });
' "$DIR"

echo "== Anmelde-App starten"
"${COMPOSE[@]}" up -d --wait --wait-timeout 180 konto-login

echo "== Testkonten"
node "$WURZEL/konto/pruefung/testkonten.mjs" \
  --basis http://localhost:8080 \
  --schluessel "$DIR/einrichtung.pem" \
  --ausgabe "$DIR/testkonten.json"

for APP in aipfad pythonpfad sqlpfad; do
  node -e '
    const fs = require("node:fs");
    const crypto = require("node:crypto");
    const [dir, app] = process.argv.slice(1);
    const { AUTH_CLIENT_ID, AUTH_CLIENT_SECRET } = JSON.parse(fs.readFileSync(`${dir}/geheim/${app}-auth.json`));
    const hub = JSON.parse(fs.readFileSync(`${dir}/geheim/hub-auth.json`));
    const plattform = JSON.parse(fs.readFileSync(`${dir}/geheim/plattform-auth.json`));
    const ereignis = JSON.parse(fs.readFileSync(`${dir}/geheim/${app}-ereignis.json`));
    const zeilen = [
      `AUTH_EREIGNIS_SCHLUESSEL=${ereignis.AUTH_EREIGNIS_SCHLUESSEL}`,
      `AUTH_HUB_CLIENT_ID=${hub.AUTH_CLIENT_ID}`,
      `AUTH_PLATTFORM_SUB=${plattform.AUTH_PLATTFORM_SUB}`,
      "FEATURE_ZENTRALE_ANMELDUNG=an",
      "AUTH_ISSUER=http://localhost:8080",
      `AUTH_CLIENT_ID=${AUTH_CLIENT_ID}`,
      `AUTH_CLIENT_SECRET=${AUTH_CLIENT_SECRET}`,
      `AUTH_STATE_SECRET=${crypto.randomBytes(36).toString("base64url")}`,
    ];
    fs.writeFileSync(`${dir}/${app}.env`, zeilen.join("\n") + "\n", { mode: 0o600 });
  ' "$DIR" "$APP"
done

# Zugang des Hubs für die Strecke (E4.5): Client-ID und Secret, dazu die
# Umgebung des Hubs selbst (hub.env, E4.5b) samt Schlüssel der
# Konto-Ereignisse (E05B).
cp "$DIR/geheim/hub-auth.json" "$DIR/hub.json"
node -e '
  const fs = require("node:fs");
  const crypto = require("node:crypto");
  const dir = process.argv[1];
  const { AUTH_CLIENT_ID, AUTH_CLIENT_SECRET } = JSON.parse(fs.readFileSync(`${dir}/geheim/hub-auth.json`));
  const plattform = JSON.parse(fs.readFileSync(`${dir}/geheim/plattform-auth.json`));
  const ereignis = JSON.parse(fs.readFileSync(`${dir}/geheim/hub-ereignis.json`));
  const zeilen = [
    `AUTH_EREIGNIS_SCHLUESSEL=${ereignis.AUTH_EREIGNIS_SCHLUESSEL}`,
    `PLATTFORM_CLIENT_ID=${plattform.PLATTFORM_CLIENT_ID}`,
    `PLATTFORM_CLIENT_SECRET=${plattform.PLATTFORM_CLIENT_SECRET}`,
    "AUTH_ISSUER=http://localhost:8080",
    `AUTH_CLIENT_ID=${AUTH_CLIENT_ID}`,
    `AUTH_CLIENT_SECRET=${AUTH_CLIENT_SECRET}`,
    `HUB_SESSION_SECRET=${crypto.randomBytes(36).toString("base64url")}`,
    "HUB_URL=http://127.0.0.1:3210",
  ];
  fs.writeFileSync(`${dir}/hub.env`, zeilen.join("\n") + "\n", { mode: 0o600 });
' "$DIR"

echo "== Bereit: http://localhost:8080 (ZITADEL), http://localhost:3000/ui/v2/login (Anmeldung)"
