@echo off
rem Manchester Air Pollution Tracker: double-click to run.
rem Uses a JDK you already have, from JAVA_HOME, the PATH, Program Files or the JDKs IntelliJ
rem downloads. JDK 25 is preferred (the project and its CI build with it); a newer one is used otherwise.
rem Run "start.bat rebuild" after changing the code.
setlocal
cd /d "%~dp0"
title Manchester Air Pollution Tracker

call :find_jdk
if not defined CHOSEN (
    echo Java 25 was not found. Install it, then double-click start.bat again:
    echo     winget install EclipseAdoptium.Temurin.25.JDK
    echo If JDK 25 is already installed somewhere else, set JAVA_HOME to its folder.
    echo.
    pause
    exit /b 1
)
set "JAVA_HOME=%CHOSEN%"
set "PATH=%CHOSEN%\bin;%PATH%"
echo Using Java %CHOSEN_VERSION% from "%CHOSEN%"

set "JAR=backend\target\manchester_air_pollution.jar"
if /i "%~1"=="rebuild" goto :build
if exist "%JAR%" goto :run
:build
echo Building the app. The first build downloads what it needs and takes a few minutes...
call backend\mvnw.cmd -B -ntp -f backend\pom.xml package -DskipTests
if errorlevel 1 (
    echo.
    echo The build failed. Scroll up for the error.
    pause
    exit /b 1
)

:run
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "for ($i = 0; $i -lt 90; $i++) { try { Invoke-WebRequest http://127.0.0.1:8080/actuator/health -UseBasicParsing -TimeoutSec 2 | Out-Null; Start-Process 'http://localhost:8080'; break } catch { Start-Sleep 2 } }"
echo.
echo   Manchester Air Pollution Tracker
echo   Your browser opens http://localhost:8080 when the app is ready.
echo   Sign in with the sample account:  demo  /  demo
echo   Press Ctrl+C in this window to stop the app.
echo.
rem Only this PC can reach the app, so Windows Firewall has nothing to ask about.
java -jar "%JAR%" --server.address=127.0.0.1
exit /b

rem Sets CHOSEN to the folder of a JDK 25 if there is one, otherwise of the first JDK above 25 found.
:find_jdk
set "JDK25="
set "JDKNEW="
set "JDKNEW_VERSION="
set "CHOSEN="
set "CHOSEN_VERSION="
if defined JAVA_HOME call :consider "%JAVA_HOME%\bin\java.exe"
for /f "delims=" %%J in ('where java 2^>nul') do call :consider "%%J"
for /d %%D in ("%ProgramFiles%\Eclipse Adoptium\jdk-*" "%ProgramFiles%\Java\jdk*" "%ProgramFiles%\Microsoft\jdk-*" "%ProgramFiles%\Zulu\zulu*" "%ProgramFiles%\Amazon Corretto\jdk*" "%ProgramFiles%\BellSoft\LibericaJDK-*" "%USERPROFILE%\.jdks\*") do call :consider "%%~fD\bin\java.exe"
if defined JDKNEW set "CHOSEN=%JDKNEW%"
if defined JDKNEW set "CHOSEN_VERSION=%JDKNEW_VERSION%"
if defined JDK25 set "CHOSEN=%JDK25%"
if defined JDK25 set "CHOSEN_VERSION=25"
del "%TEMP%\mtp-java-all.txt" "%TEMP%\mtp-java.txt" 2>nul
exit /b 0

rem Asks one java.exe for its version and folder, and keeps it if it is a full JDK of version 25 or newer.
:consider
if defined JDK25 exit /b 0
if not exist "%~1" exit /b 0
"%~1" -XshowSettings:properties -version >"%TEMP%\mtp-java-all.txt" 2>&1
findstr /c:"java.specification.version =" /c:"java.home =" "%TEMP%\mtp-java-all.txt" >"%TEMP%\mtp-java.txt"
set "SPEC="
set "HOMEDIR="
for /f "usebackq tokens=1,* delims==" %%A in ("%TEMP%\mtp-java.txt") do (
    if "%%A"=="    java.specification.version " set "SPEC=%%B"
    if "%%A"=="    java.home " set "HOMEDIR=%%B"
)
if not defined SPEC exit /b 0
if not defined HOMEDIR exit /b 0
set "SPEC=%SPEC: =%"
set "HOMEDIR=%HOMEDIR:~1%"
if not exist "%HOMEDIR%\bin\javac.exe" exit /b 0
if "%SPEC%"=="25" set "JDK25=%HOMEDIR%"
if "%SPEC%"=="25" exit /b 0
if defined JDKNEW exit /b 0
for /f "delims=." %%M in ("%SPEC%") do if %%M GTR 25 set "JDKNEW=%HOMEDIR%"
if defined JDKNEW set "JDKNEW_VERSION=%SPEC%"
exit /b 0
