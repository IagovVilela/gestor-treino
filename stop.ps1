# Script para parar todos os servidores
# Execute: .\stop.ps1

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  PARANDO SERVIDORES - GESTAO DE TREINOS" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$ErrorColor = "Red"
$SuccessColor = "Green"
$InfoColor = "Cyan"
$WarningColor = "Yellow"

# Funcao para finalizar processos em portas especificas
function Stop-PortProcess {
    param([int]$Port)
    try {
        $processes = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue | 
            Select-Object -ExpandProperty OwningProcess -Unique
        if ($processes) {
            foreach ($processId in $processes) {
                $processName = (Get-Process -Id $processId -ErrorAction SilentlyContinue).ProcessName
                Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
                Write-Host "    [OK] Processo $processName (PID: $processId) na porta $Port finalizado" -ForegroundColor $SuccessColor
            }
            Start-Sleep -Seconds 1
            return $true
        }
        return $false
    } catch {
        return $false
    }
}

# Ler PIDs salvos
$backendPid = $null
$frontendPid = $null

if (Test-Path ".backend.pid") {
    try {
        $backendPid = Get-Content ".backend.pid" -ErrorAction SilentlyContinue
    } catch {}
}

if (Test-Path ".frontend.pid") {
    try {
        $frontendPid = Get-Content ".frontend.pid" -ErrorAction SilentlyContinue
    } catch {}
}

# Parar processos por PID
Write-Host "[1/3] Parando processos por PID..." -ForegroundColor $InfoColor
if ($backendPid) {
    try {
        $process = Get-Process -Id $backendPid -ErrorAction SilentlyContinue
        if ($process) {
            Stop-Process -Id $backendPid -Force -ErrorAction SilentlyContinue
            Write-Host "    [OK] Backend (PID: $backendPid) parado" -ForegroundColor $SuccessColor
        }
    } catch {}
}

if ($frontendPid) {
    try {
        $process = Get-Process -Id $frontendPid -ErrorAction SilentlyContinue
        if ($process) {
            Stop-Process -Id $frontendPid -Force -ErrorAction SilentlyContinue
            Write-Host "    [OK] Frontend (PID: $frontendPid) parado" -ForegroundColor $SuccessColor
        }
    } catch {}
}
Write-Host ""

# Parar processos por porta
Write-Host "[2/3] Parando processos nas portas..." -ForegroundColor $InfoColor
$stoppedBackend = Stop-PortProcess -Port 3001
$stoppedFrontend = Stop-PortProcess -Port 3000

if (-not $stoppedBackend) {
    Write-Host "    Nenhum processo encontrado na porta 3001" -ForegroundColor Gray
}
if (-not $stoppedFrontend) {
    Write-Host "    Nenhum processo encontrado na porta 3000" -ForegroundColor Gray
}
Write-Host ""

# Limpar arquivos PID
Write-Host "[3/3] Limpando arquivos temporarios..." -ForegroundColor $InfoColor
try {
    if (Test-Path ".backend.pid") {
        Remove-Item ".backend.pid" -Force -ErrorAction SilentlyContinue
        Write-Host "    [OK] Arquivo .backend.pid removido" -ForegroundColor $SuccessColor
    }
    if (Test-Path ".frontend.pid") {
        Remove-Item ".frontend.pid" -Force -ErrorAction SilentlyContinue
        Write-Host "    [OK] Arquivo .frontend.pid removido" -ForegroundColor $SuccessColor
    }
} catch {
    Write-Host "    [AVISO] Erro ao limpar arquivos: $_" -ForegroundColor $WarningColor
}
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  SERVIDORES PARADOS COM SUCESSO!" -ForegroundColor $SuccessColor
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "Pressione qualquer tecla para fechar..." -ForegroundColor DarkGray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
