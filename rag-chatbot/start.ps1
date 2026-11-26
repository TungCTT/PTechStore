param(
    [string]$HostAddress = "0.0.0.0",
    [int]$Port = 8000,
    [switch]$NoReload
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$uvicornCandidates = @(
    (Join-Path $PSScriptRoot "venv\Scripts\uvicorn.exe"),
    (Join-Path $PSScriptRoot ".venv\Scripts\uvicorn.exe")
)

$uvicornCmd = $uvicornCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $uvicornCmd) {
    $cmdInPath = Get-Command uvicorn -ErrorAction SilentlyContinue
    if ($cmdInPath) {
        $uvicornCmd = $cmdInPath.Source
    }
}

if (-not $uvicornCmd) {
    Write-Error "Khong tim thay uvicorn (da kiem tra venv\, .venv\ va PATH). Hay tao moi truong ao va cai dat: python -m venv venv && .\venv\Scripts\pip install -r requirements.txt"
    exit 1
}

$argsList = @("app.main:app", "--host", $HostAddress, "--port", "$Port")
if (-not $NoReload) {
    $argsList += "--reload"
}

Write-Host "Starting PTechStore RAG Chatbot on http://${HostAddress}:${Port} ..." -ForegroundColor Cyan
& $uvicornCmd @argsList
exit $LASTEXITCODE
