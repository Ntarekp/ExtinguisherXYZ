# Export TZW PostgreSQL database to ./exports/
# Usage: .\scripts\export-database.ps1
# Docker Postgres on host port 5433: $env:DB_PORT=5433

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

if (Test-Path .env) { Get-Content .env | ForEach-Object {
  if ($_ -match '^\s*([^#=]+)=(.*)$') { Set-Item -Path "env:$($matches[1].Trim())" -Value $matches[2].Trim() }
}}

$hostName = if ($env:DB_HOST) { $env:DB_HOST } else { "localhost" }
$port     = if ($env:DB_PORT) { $env:DB_PORT } else { "5432" }
$db       = if ($env:DB_NAME) { $env:DB_NAME } else { "twz_extinguisher_db" }
$user     = if ($env:DB_USER) { $env:DB_USER } else { "postgres" }
$pass     = $env:DB_PASS

$outDir = Join-Path (Get-Location) "exports"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$stamp = Get-Date -Format "yyyy-MM-dd_HHmmss"
$outfile = Join-Path $outDir "twz_${db}_${stamp}.sql"

$env:PGPASSWORD = $pass
Write-Host "Exporting $db @ ${hostName}:${port} -> $outfile"
& pg_dump -h $hostName -p $port -U $user -d $db --no-owner --no-acl -f $outfile
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed" }
Write-Host "Database export complete."
