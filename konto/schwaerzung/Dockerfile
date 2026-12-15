# Befristeter Railway-Job für die Schwärzung gelöschter Konten und die Fristen
# bestehender Konten
# (docs/betrieb/RUNBOOKS.md, R8). Kontext ist konto/ wie bei der Übernahme
# (Railway: rootDirectory /konto, dockerfilePath schwaerzung/Dockerfile).
FROM node:24-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5
WORKDIR /app
COPY schwaerzung/package.json schwaerzung/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY schwaerzung/regeln.mjs schwaerzung/fristen.mjs schwaerzung/datenbank.mjs \
  schwaerzung/bestand.mjs schwaerzung/schwaerzen.mjs ./
USER node
CMD ["node", "schwaerzen.mjs"]
