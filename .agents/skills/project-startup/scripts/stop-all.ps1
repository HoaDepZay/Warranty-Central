# Stop all dev servers on ports 8000, 5173, 8080
$ErrorActionPreference = "SilentlyContinue"

Write-Host "Dang dung cac tien trinh web dev tren port 8000, 5173, 8080..." -ForegroundColor Yellow

$ports = @(8000, 5173, 8080)
foreach ($port in $ports) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    foreach ($conn in $conns) {
        $proc = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
        if ($proc) {
            Write-Host ("Dung tien trinh PID {0} ({1}) tren port {2}..." -f $proc.Id, $proc.ProcessName, $port) -ForegroundColor Cyan
            Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
        }
    }
}

Write-Host "Hoan tat dung tien trinh." -ForegroundColor Green
