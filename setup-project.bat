@echo off
echo === Backend ===
cd /d "%~dp0backend"
call composer install || goto :error
if not exist .env (
    copy .env.example .env
    call php artisan key:generate || goto :error
)
call php artisan migrate:fresh --seed || goto :error

echo === Frontend ===
cd /d "%~dp0frontend"
if not exist .env copy .env.example .env
call npm install || goto :error

echo.
echo Everything is ready.
pause
exit /b 0

:error
echo.
echo A step failed. Read the message above, fix it, then run this file again.
pause
exit /b 1