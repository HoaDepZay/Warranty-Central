# Health check script for Warranty-Central project
$ErrorActionPreference = "SilentlyContinue"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " KIEM TRA SUC KHOE HE SINH THAI DU AN" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

$services = @(
    @{ Name = "MySQL Database"; Port = 3306 },
    @{ Name = "Laravel Backend"; Port = 8000 },
    @{ Name = "Vite Dev Server"; Port = 5173 },
    @{ Name = "Laravel Reverb WS"; Port = 8080 }
)

foreach ($svc in $services) {
    $conn = Get-NetTCPConnection -LocalPort $svc.Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($conn) {
        $proc = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
        Write-Host ("[OK]   {0,-20} (Port {1}): Running (PID {2} - {3})" -f $svc.Name, $svc.Port, $conn.OwningProcess, $proc.ProcessName) -ForegroundColor Green
    } else {
        Write-Host ("[FAIL] {0,-20} (Port {1}): Not running / Not listening" -f $svc.Name, $svc.Port) -ForegroundColor Red
    }
}

Write-Host "`nKiem tra phan hoi HTTP tu Laravel..." -ForegroundColor Yellow
try {
    $res = Invoke-WebRequest -Uri "http://127.0.0.1:8000/login" -UseBasicParsing -TimeoutSec 5
    if ($res.StatusCode -eq 200) {
        Write-Host "[OK]   HTTP 200 OK tai http://127.0.0.1:8000/login" -ForegroundColor Green
    } else {
        Write-Host ("[WARN] HTTP Status {0} tai http://127.0.0.1:8000/login" -f $res.StatusCode) -ForegroundColor Yellow
    }
} catch {
    Write-Host "[FAIL] Khong the ket noi toi http://127.0.0.1:8000/login" -ForegroundColor Red
}

Write-Host "==========================================" -ForegroundColor Cyan
