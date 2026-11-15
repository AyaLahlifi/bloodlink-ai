@echo off
echo Installing the tools for BloodLink (already installed ones are skipped)...
winget install --id Git.Git -e
winget install --id GitHub.cli -e
winget install --id Microsoft.VisualStudioCode -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id BeyondCode.Herd -e
winget install --id Oracle.MySQL -e
winget install --id Oracle.MySQLWorkbench -e
echo.
echo Finished. Close this window, then follow the next step in docs/SETUP.md.
pause