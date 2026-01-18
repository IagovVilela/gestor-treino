# Script simplificado para iniciar servidores (sem logs em tempo real)
# Execute: .\start-simple.ps1

Write-Host "🚀 Iniciando Sistema de Gestão de Treinos..." -ForegroundColor Cyan
Write-Host ""

# Iniciar MySQL
Write-Host "🗄️  Iniciando MySQL..." -ForegroundColor Yellow
docker-compose up -d
Start-Sleep -Seconds 5

# Iniciar Backend em nova janela
Write-Host "🔧 Iniciando Backend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; npm run start:dev"

# Aguardar backend iniciar
Start-Sleep -Seconds 5

# Iniciar Frontend em nova janela
Write-Host "🎨 Iniciando Frontend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Write-Host ""
Write-Host "✅ Servidores iniciados em janelas separadas!" -ForegroundColor Green
Write-Host ""
Write-Host "📍 URLs:" -ForegroundColor Yellow
Write-Host "   Frontend:  http://localhost:3000" -ForegroundColor White
Write-Host "   Backend:   http://localhost:3001" -ForegroundColor White
Write-Host "   Swagger:   http://localhost:3001/api" -ForegroundColor White
Write-Host ""








