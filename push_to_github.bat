@echo off
cd /d "c:\Users\Shehreyar\Downloads\project\citistone"
echo ===========================================
echo Pushing Citi Stone ERP to GitHub...
echo ===========================================
git push -u origin main
echo.
echo ===========================================
if %ERRORLEVEL% EQU 0 (
    echo SUCCESS: Code successfully pushed to GitHub!
) else (
    echo Error during push. Please check your GitHub login or create repo if not done.
)
echo ===========================================
pause

