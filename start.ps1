$root = $PSScriptRoot
$mvn = Join-Path $root "apache-maven-3.9.6\bin\mvn.cmd"
$tempDir = Join-Path $env:TEMP "hospital-launcher"

# ==============================
#           BUILD
# ==============================
Write-Host ""
Write-Host "  ==========================================" -ForegroundColor Cyan
Write-Host "    Building Hospital Management System...  " -ForegroundColor Cyan
Write-Host "  ==========================================" -ForegroundColor Cyan
Write-Host ""

& cmd /c "`"$mvn`" clean package -DskipTests -f `"$root\pom.xml`""

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "  Build FAILED!" -ForegroundColor Red
    Read-Host "  Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "  Build OK! Launching services..." -ForegroundColor Green
Write-Host ""

# ==============================
#   CREATE LAUNCHER SCRIPTS
# ==============================
if (Test-Path $tempDir) { Remove-Item $tempDir -Recurse -Force }
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

$services = [ordered]@{
    eureka      = @{ color="0E"; title="EUREKA SERVER [8761]";          delay=0;  cmd="java -Dspring.output.ansi.enabled=never -jar `"$root\eureka-server\target\eureka-server-1.0.0.jar`"" }
    config      = @{ color="0D"; title="CONFIG SERVER [8888]";          delay=15; cmd="java -Dspring.output.ansi.enabled=never -jar `"$root\config-server\target\config-server-1.0.0.jar`"" }
    gateway     = @{ color="0B"; title="API GATEWAY [8080]";            delay=45; cmd="java -Dspring.output.ansi.enabled=never -jar `"$root\api-gateway\target\api-gateway-1.0.0.jar`"" }
    patient     = @{ color="0A"; title="PATIENT SERVICE [8081]";        delay=30; cmd="java -Dspring.output.ansi.enabled=never -jar `"$root\patient-service\target\patient-service-1.0.0.jar`"" }
    appointment = @{ color="0C"; title="APPOINTMENT SERVICE [8082]";    delay=30; cmd="java -Dspring.output.ansi.enabled=never -jar `"$root\appointment-service\target\appointment-service-1.0.0.jar`"" }
    medical     = @{ color="09"; title="MEDICAL RECORD SERVICE [8083]"; delay=30; cmd="java -Dspring.output.ansi.enabled=never -jar `"$root\medical-record-service\target\medical-record-service-1.0.0.jar`"" }
    frontend    = @{ color="0F"; title="FRONTEND [3000]";               delay=55; cmd="cd /d `"$root\frontend`" && python -m http.server 3000" }
}

foreach ($name in $services.Keys) {
    $s = $services[$name]
    $lines = @()
    $lines += "@echo off"
    $lines += "color $($s.color)"
    $lines += "title $($s.title)"
    $lines += "echo."
    $lines += "echo   ========================================"
    $lines += "echo     $($s.title)"
    $lines += "echo   ========================================"
    $lines += "echo."
    if ($s.delay -gt 0) {
        $lines += "echo   Waiting $($s.delay)s for dependencies..."
        $lines += "timeout /t $($s.delay) /nobreak >nul"
        $lines += "echo   Starting..."
        $lines += "echo."
    }
    $lines += $s.cmd
    Set-Content -Path (Join-Path $tempDir "$name.cmd") -Value ($lines -join "`r`n") -Encoding ASCII
}

# ==============================
#   LAUNCH WINDOWS TERMINAL
# ==============================
# Layout (matches the diagram):
#
#  +----------+----------+---------------+----------+
#  | Eureka   | Api      |               | Medical  |
#  | Server   | Gateway  |  Appointment  | Record   |
#  |  (0E)    |  (0B)    |   Service     | Service  |
#  +----------+----------+    (0C)       +----------+
#  | Config   | Frontend |               | Patient  |
#  | Server   | Server   |               | Service  |
#  |  (0D)    |  (0F)    |               |  (0A)    |
#  +----------+----------+---------------+----------+
#
# Build order:
#   1. Eureka (full window)
#   2. split-V 75% -> Gateway (right 75%)
#   3. split-V 66% -> Appointment (right 66% of 75%)
#   4. split-V 50% -> Medical Record (right 50% of remaining)
#   5. split-H 50% Medical Record -> Patient (bottom right)
#   6. move left -> Appointment (skip, full height)
#   7. move left -> Gateway
#   8. split-H 50% Gateway -> Frontend (bottom 2nd col)
#   9. move left -> Eureka
#  10. split-H 50% Eureka -> Config (bottom left)

$e = Join-Path $tempDir "eureka.cmd"
$c = Join-Path $tempDir "config.cmd"
$g = Join-Path $tempDir "gateway.cmd"
$p = Join-Path $tempDir "patient.cmd"
$a = Join-Path $tempDir "appointment.cmd"
$m = Join-Path $tempDir "medical.cmd"
$f = Join-Path $tempDir "frontend.cmd"

# Write wt command to a temp .cmd file to avoid PowerShell quote mangling
$launchFile = Join-Path $tempDir "_launch.cmd"
$wtCmd = "wt -M " +
    "cmd /k $e ; " +
    "split-pane -V --size 0.75 cmd /k $g ; " +
    "split-pane -V --size 0.6667 cmd /k $a ; " +
    "split-pane -V --size 0.5 cmd /k $m ; " +
    "split-pane -H --size 0.5 cmd /k $p ; " +
    "move-focus -d left ; " +
    "move-focus -d left ; " +
    "split-pane -H --size 0.5 cmd /k $f ; " +
    "move-focus -d left ; " +
    "split-pane -H --size 0.5 cmd /k $c"
Set-Content -Path $launchFile -Value $wtCmd -Encoding ASCII
Start-Process cmd -ArgumentList "/c `"$launchFile`"" -WindowStyle Hidden

# ==============================
#           INFO
# ==============================
Write-Host "  ==========================================" -ForegroundColor Green
Write-Host "    All services launching!                 " -ForegroundColor Green
Write-Host "  ==========================================" -ForegroundColor Green
Write-Host ""
Write-Host "    Eureka Dashboard : http://localhost:8761" -ForegroundColor Yellow
Write-Host "    API Gateway      : http://localhost:8080" -ForegroundColor Cyan
Write-Host "    Frontend         : http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "    Services will be ready in ~60 seconds.  " -ForegroundColor Gray
Write-Host "  ==========================================" -ForegroundColor Green
Write-Host ""
