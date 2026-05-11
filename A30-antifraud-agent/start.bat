@echo off
chcp 65001 >nul
echo ==========================================
echo   灵盾反诈卫士 - 启动脚本
echo ==========================================
echo.

:: 检查Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Python，请先安装Python 3.8+
    pause
    exit /b 1
)

:: 检查Node
node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Node.js，请先安装Node.js 16+
    pause
    exit /b 1
)

echo [1/3] 正在启动后端服务...
cd /d D:\projects\A30-antifraud-agent\backend
start "后端服务" cmd /k "python -m uvicorn app.main:app --reload --port 8000"

timeout /t 3 /nobreak >nul

echo [2/3] 正在启动前端服务...
cd /d D:\projects\A30-antifraud-agent\frontend
start "前端服务" cmd /k "npm run dev"

timeout /t 3 /nobreak >nul

echo [3/3] 启动完成！
echo.
echo ==========================================
echo  访问地址:
echo   前端界面: http://localhost:5173
echo   API文档:  http://localhost:8000/docs
echo ==========================================
echo.
pause
