@echo off
set MVN=%~dp0apache-maven-3.9.6\bin\mvn.cmd

echo.
echo   ==========================================
echo     Rebuilding Hospital Management System...
echo   ==========================================
echo.

call "%MVN%" clean package -DskipTests -f "%~dp0pom.xml"

if %errorlevel% neq 0 (
    echo.
    echo   Build FAILED!
    pause
    exit /b 1
)

echo.
echo   Build OK!
echo.
pause
