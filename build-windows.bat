@echo off
setlocal
echo === Building Astral Scavenger for Windows ===
call npm install
if errorlevel 1 goto :error

call npm run build
if errorlevel 1 goto :error

echo === Installing Electron packager (temporary, not modifying package.json) ===
call npm install --no-save electron electron-builder
if errorlevel 1 goto :error

echo === Packaging Windows EXE (portable + installer) ===
call npx electron-builder --win --config electron-builder.json --publish never
if errorlevel 1 goto :error

echo.
echo Done! Find your .exe files inside the "release" folder.
pause
exit /b 0

:error
echo.
echo Build failed! Check the error output above.
pause
exit /b 1
