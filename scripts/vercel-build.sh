#!/usr/bin/env bash
set -euo pipefail
cd apps/api && npx prisma generate
cd ../web && npm run build
cd ../admin && npm run build
cd ../api && npm run build
