#!/usr/bin/env bash
set -euo pipefail
npm install --no-audit --no-fund --prefix apps/api
npm install --no-audit --no-fund --prefix apps/web
npm install --no-audit --no-fund --prefix apps/admin
