#!/usr/bin/env sh
set -e
cd "$(dirname "$0")"
cd frontend
npm install
cd ../backend
python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m playwright install chromium
