# Starts Secret Santa with its settings (cicd-pipeline.md, stage 8).
# Copy this file to start-santa.ps1 (git-ignored), set SANTA_BASE_URL to your
# Tailscale Funnel address, then run: powershell -File .\start-santa.ps1
# Then make sure Funnel is on: tailscale funnel --bg 8080
# Run this in a terminal window and do not redirect its output: it prints the organizer link.

$env:SANTA_BASE_URL = 'https://your-computer.your-tailnet.ts.net'
$env:SANTA_HOST = '127.0.0.1'
$env:SANTA_PORT = '8080'
$env:SANTA_HOST_PORT = '8081'
$env:SANTA_DB_PATH = 'data/santa.db'
$env:SANTA_LOG_PATH = 'data/errors.log'
$env:SANTA_BACKUP_DIR = 'data/backups'

Set-Location -Path $PSScriptRoot
node src/server.js
