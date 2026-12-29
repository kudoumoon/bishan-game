@echo off
setlocal
call "%~1\Common7\Tools\VsDevCmd.bat" -arch=x64 -host_arch=x64 || exit /b 1
echo SDK %WindowsSdkDir% %WindowsSDKVersion%
pushd "%~2" || exit /b 2
cl.exe /nologo /W4 /std:c++20 /EHsc "%~dp0compiler-check.cpp" /Fe:compiler-check.exe || exit /b 3
compiler-check.exe
set "status=%ERRORLEVEL%"
popd
exit /b %status%
