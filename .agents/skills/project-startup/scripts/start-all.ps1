# Startup script for Warranty-Central project
$ErrorActionPreference = "SilentlyContinue"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " KHOI CHAY TOAN BO HE SINH THAI DU AN" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# 1. Kiem tra MySQL
$mysqlConn = Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $mysqlConn) {
    Write-Host "MySQL chua chay. Dang khoi dong MySQL Laragon..." -ForegroundColor Yellow
    $mysqldPath = "C:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysqld.exe"
    if (Test-Path $mysqldPath) {
        Start-Process -FilePath $mysqldPath -ArgumentList "--standalone" -WindowStyle Hidden
        Start-Sleep -Seconds 3
    } else {
        Write-Host "Khong tim thay mysqld.exe tai Laragon. Vui long bat Laragon thu cong!" -ForegroundColor Red
    }
} else {
    Write-Host "[OK] MySQL dang chay tren port 3306." -ForegroundColor Green
}

# 2. Giai phong port cu neu bi xung dot (vi du: Lap7, Apache, Node treo)
$ports = @(8000, 5173, 8080)
foreach ($port in $ports) {
    $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($conn) {
        $proc = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
        Write-Host ("Giai phong port {0} (PID {1} - {2})..." -f $port, $conn.OwningProcess, $proc.ProcessName) -ForegroundColor Yellow
        Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
    }
}

Start-Sleep -Seconds 2

# 3. Khoi chay npm run start (concurrently)
Write-Host "Dang khoi chay cuong trinh: npm run start..." -ForegroundColor Cyan
$appPath = Join-Path $PSScriptRoot "..\..\..\Warranty-Central-App"
if (Test-Path $appPath) {
    Push-Location $appPath
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run start" -WindowStyle Minimized
    Pop-Location
} else {
    Write-Host "Khong tim thay thu muc Warranty-Central-App!" -ForegroundColor Red
    exit 1
}

# 4. Cho cac service san sang (5 giay)
Write-Host "Cho cac dich vu san sang..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# 5. Kiem tra suc khoe sau khi bat
$healthScript = Join-Path $PSScriptRoot "check-health.ps1"
if (Test-Path $healthScript) {
    & $healthScript
}
