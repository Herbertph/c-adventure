#!/usr/bin/env bash
# Apply the QA lesson seed to the local lesson_qa database (DESTRUCTIVE).
# Truncates lesson + progress. Use only when resetting shared lesson data.
set -euo pipefail
cd "$(dirname "$0")/.."
docker exec -i lesson-db psql -U cadventure -d lesson_qa -v ON_ERROR_STOP=1 < fixtures/seed-lessons.sql
echo "seed applied: 3 lessons"
