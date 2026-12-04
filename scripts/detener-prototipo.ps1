$ErrorActionPreference = 'Stop'
$proyecto = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $proyecto '.prototype-runtime/servidor.json'
if (!(Test-Path -LiteralPath $pidFile)) { Write-Output 'No hay servidor de prototipo registrado.'; return }
$guardado = Get-Content -LiteralPath $pidFile -Raw | ConvertFrom-Json
$proceso = Get-Process -Id $guardado.id -ErrorAction SilentlyContinue
if ($proceso -and $proceso.ProcessName -eq 'node' -and $proceso.StartTime.ToUniversalTime() -eq ([datetime]$guardado.inicio).ToUniversalTime()) {
  Stop-Process -Id $proceso.Id
  Write-Output 'Servidor estático del prototipo detenido. Los datos del navegador se conservan.'
} else { Write-Output 'El servidor registrado ya terminó. No se detuvo ningún otro proceso.' }
Remove-Item -LiteralPath $pidFile
