param([switch]$Compilar)
$ErrorActionPreference = 'Stop'
$proyecto = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $proyecto '.prototype-runtime'
New-Item -ItemType Directory -Path $runtime -Force | Out-Null
$pidFile = Join-Path $runtime 'servidor.json'
if ($Compilar -or !(Test-Path -LiteralPath (Join-Path $proyecto 'sicopri_frontend/dist/sistema/browser/index.html'))) {
  Push-Location (Join-Path $proyecto 'sicopri_frontend')
  try { & npm.cmd run build; if ($LASTEXITCODE -ne 0) { throw 'La compilación falló.' } } finally { Pop-Location }
}
if (Test-Path -LiteralPath $pidFile) {
  $guardado = Get-Content -LiteralPath $pidFile -Raw | ConvertFrom-Json
  $anterior = Get-Process -Id $guardado.id -ErrorAction SilentlyContinue
  if ($anterior -and $anterior.StartTime.ToUniversalTime() -eq ([datetime]$guardado.inicio).ToUniversalTime()) {
    Write-Output 'SIQRED ya está ejecutándose: http://127.0.0.1:4206/'
    return
  }
}
$node = (Get-Command node.exe -ErrorAction Stop).Source
$servidor = Join-Path $PSScriptRoot 'servir-prototipo.cjs'
$proceso = Start-Process -FilePath $node -ArgumentList @(('"' + $servidor + '"')) -WindowStyle Hidden -WorkingDirectory $proyecto -RedirectStandardOutput (Join-Path $runtime 'servidor.log') -RedirectStandardError (Join-Path $runtime 'servidor-error.log') -PassThru
@{ id=$proceso.Id; inicio=$proceso.StartTime.ToUniversalTime().ToString('o'); servidor=$servidor } | ConvertTo-Json | Set-Content -LiteralPath $pidFile -Encoding utf8
Start-Sleep -Milliseconds 700
if ($proceso.HasExited) { throw ('El servidor no pudo iniciar. Consulte ' + (Join-Path $runtime 'servidor-error.log')) }
Write-Output 'SIQRED — PROTOTIPO INTERACTIVO: http://127.0.0.1:4206/'
Write-Output 'Para detener: .\scripts\detener-prototipo.ps1'
