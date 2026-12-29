#requires -Version 5.1
[CmdletBinding()]
param(
    [ValidateSet('Open','Check','Doctor','Compiler','Smoke','Package','Shipping')]
    [string]$Action = 'Doctor',
    [string]$EngineRoot = $env:BISHAN_UE_ROOT,
    [string]$DataRoot = $env:BISHAN_DATA_ROOT
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$project = Join-Path $repo 'Unreal\Bishan\Bishan.uproject'
if (!$DataRoot) { $DataRoot = 'D:\Bishan' }

function New-OutputDirectory([string]$subdirectory) {
    $path = Join-Path $DataRoot $subdirectory
    return [IO.Directory]::CreateDirectory($path).FullName
}

function Find-Engine {
    $manifest = Join-Path $env:ProgramData 'Epic\UnrealEngineLauncher\LauncherInstalled.dat'
    $installed = @()
    if (Test-Path -LiteralPath $manifest -PathType Leaf) {
        $apps = (Get-Content -Raw -Encoding UTF8 -LiteralPath $manifest | ConvertFrom-Json).InstallationList
        $installed = @($apps | Where-Object { $_.AppName -eq 'UE_5.9' } | ForEach-Object { $_.InstallLocation.TrimEnd('\') })
    }
    # Current Epic Online Services installs may only register individual .item records.
    $items = Join-Path $env:ProgramData 'Epic\EpicGamesLauncher\Data\Manifests'
    if (Test-Path -LiteralPath $items -PathType Container) {
        foreach ($record in Get-ChildItem -LiteralPath $items -Filter '*.item' -File) {
            try {
                $app = Get-Content -Raw -Encoding UTF8 -LiteralPath $record.FullName | ConvertFrom-Json
                if ($app.AppName -eq 'UE_5.9' -and $app.bIsIncompleteInstall -eq $false -and $app.InstallLocation) {
                    $installed += $app.InstallLocation.TrimEnd('\')
                }
            } catch { Write-Verbose "Skipping unreadable launcher record $($record.Name)" }
        }
    }
    if ($EngineRoot) {
        $paths = @($EngineRoot)
    } else {
        $paths = @('D:\Epic\UE_5.9', 'D:\Epic Games\UE_5.9') + $installed
    }
    foreach ($path in ($paths | Select-Object -Unique)) {
        if (!(Test-Path -LiteralPath $path -PathType Container)) { continue }
        $path = (Get-Item -LiteralPath $path).FullName.TrimEnd('\')
        if ((Test-Path -LiteralPath "$path\.egstore\.lock") -or
            ((Test-Path -LiteralPath "$path\.egstore") -and $installed -notcontains $path)) {
            Write-Warning "Epic has not finished registering $path"
            continue
        }
        $required = @('Build\Build.version','Binaries\Win64\UnrealEditor.exe',
            'Binaries\Win64\UnrealEditor-Cmd.exe','Build\BatchFiles\RunUAT.bat')
        $missing = @($required | Where-Object { !(Test-Path -LiteralPath "$path\Engine\$_" -PathType Leaf) })
        if ($missing.Count) {
            Write-Warning "Incomplete install at $path. Missing $($missing -join ', ')."
            continue
        }
        $v = Get-Content -Raw -Encoding UTF8 -LiteralPath "$path\Engine\Build\Build.version" | ConvertFrom-Json
        if ($v.MajorVersion -ne 5 -or $v.MinorVersion -ne 9 -or $v.BranchName -match 'preview|earlyaccess') {
            Write-Warning "Unexpected engine build at $path"
            continue
        }
        Write-Host "[OK] UE 5.9.$($v.PatchVersion) CL $($v.Changelist) at $path"
        return $path
    }
    throw 'UE 5.9 release not ready. In Epic Games Launcher, sign in and install from Unreal Engine > Library to D:\Epic\UE_5.9. See tools\README.md.'
}

function Test-Compiler {
    $finder = Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) 'Microsoft Visual Studio\Installer\vswhere.exe'
    if (!(Test-Path -LiteralPath $finder)) { throw 'Missing vswhere. Install the MSVC x64 Build Tools for C++ work.' }
    $vs = & $finder -latest -products '*' -version '[17.14,18.0)' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if (!$vs) { throw 'Build Tools 2022 17.14 x64 not found. This check targets the team toolchain.' }
    $output = New-OutputDirectory 'Checks\Compiler'
    & "$PSScriptRoot\Test-Compiler.cmd" $vs $output
    if ($LASTEXITCODE -ne 0) { throw "Standalone compiler check failed ($LASTEXITCODE)." }
    Write-Host '[OK] Compiled, linked and ran a Windows x64 program.'
}

function Test-Editor([string]$engine) {
    $dir = New-OutputDirectory ('Checks\UE-' + [guid]::NewGuid().ToString('N'))
    $env:BISHAN_REPORT = Join-Path $dir 'probe.json'
    $env:BISHAN_EXPECT_PROJECT = $project
    $log = Join-Path $dir 'editor.log'
    $arguments = @(
        ('"{0}"' -f $project), '-run=pythonscript', ('-script="{0}\editor_probe.py"' -f $PSScriptRoot),
        '-unattended', '-nop4', '-nosplash', '-nosound', '-nullrhi', '-UTF8Output', ('-abslog="{0}"' -f $log)
    )
    Write-Host "Checking the editor. Log: $log"
    $proc = Start-Process -FilePath "$engine\Engine\Binaries\Win64\UnrealEditor-Cmd.exe" -ArgumentList $arguments -WindowStyle Hidden -PassThru
    if (!$proc.WaitForExit(1200000)) {
        $proc.Kill()
        throw "Editor probe timed out after 20 minutes. See $log"
    }
    if ($proc.ExitCode -ne 0 -or !(Test-Path -LiteralPath $env:BISHAN_REPORT -PathType Leaf)) {
        throw "Editor failed or did not write its report (exit $($proc.ExitCode)). See $log"
    }
    $report = Get-Content -LiteralPath $env:BISHAN_REPORT -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($report.project -ne $project -or $report.version -notmatch '^5\.9\.' -or $report.map -ne '/Engine/Maps/Entry') {
        throw "Unexpected editor report. See $log"
    }
    Write-Host "[OK] Unreal Python loaded this project. Report: $env:BISHAN_REPORT"
}

try {
    if ($Action -eq 'Compiler') { Test-Compiler; exit 0 }
    if ($Action -in @('Check','Doctor','Smoke','Package','Shipping')) {
        & "$PSScriptRoot\Test-Project.ps1"
        & "$PSScriptRoot\Test-Design.ps1"
        if ($Action -eq 'Check') { exit 0 }
    }
    if (!(Test-Path -LiteralPath $project -PathType Leaf)) { throw "Missing $project" }
    $ue = Find-Engine
    if ($Action -eq 'Doctor') { exit 0 }

    # Set only for this process and its children. Leave Windows defaults untouched.
    [Environment]::SetEnvironmentVariable('UE-LocalDataCachePath', (New-OutputDirectory 'Cache\DDC'), 'Process')
    [Environment]::SetEnvironmentVariable('UE-ZenDataPath', (New-OutputDirectory 'Cache\Zen'), 'Process')

    if ($Action -eq 'Open') {
        $p = Start-Process -FilePath "$ue\Engine\Binaries\Win64\UnrealEditor.exe" -ArgumentList ('"{0}"' -f $project) -WorkingDirectory (Split-Path $project) -PassThru -WindowStyle Normal
        Write-Host "Started Unreal Editor process $($p.Id). Use Smoke for a loading check."
        exit 0
    }

    Test-Editor $ue
    if ($Action -in @('Package','Shipping')) {
        $config = if ($Action -eq 'Shipping') { 'Shipping' } else { 'Development' }
        $archive = New-OutputDirectory ('Packages\Win64-' + $config + '-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
        $options = @('BuildCookRun', "-project=$project", '-installed', '-nop4', '-unattended',
            '-platform=Win64', "-clientconfig=$config", '-nocompileeditor',
            '-cook', '-stage', '-pak', '-archive', "-archivedirectory=$archive", '-utf8output')
        if ($config -eq 'Shipping') { $options += @('-nodebuginfo', '-compressed') }
        if (Test-Path -LiteralPath (Join-Path (Split-Path $project) 'Source')) { $options += '-build' }
        & "$ue\Engine\Build\BatchFiles\RunUAT.bat" @options
        if ($LASTEXITCODE -ne 0) { throw "RunUAT failed ($LASTEXITCODE)." }
        $exe = Get-ChildItem -LiteralPath $archive -File -Recurse -Filter 'Bishan.exe' | Select-Object -First 1
        if (!$exe -or !$exe.Length) { throw "No Bishan.exe found under $archive." }
        Write-Host "[OK] $config package: $($exe.FullName)"
        if ($config -eq 'Shipping') {
            Add-Type -AssemblyName System.IO.Compression.FileSystem
            $zip = $archive + '.zip'
            [IO.Compression.ZipFile]::CreateFromDirectory($archive, $zip)
            $size = (Get-Item -LiteralPath $zip).Length
            Write-Host ("[OK] ZIP: {0} ({1:N1} MB)" -f $zip, ($size / 1000000))
            if ($size -gt 500000000) { Write-Warning 'Over the suggested 500 MB. Review assets before submission.' }
        }
    }
} catch {
    [Console]::Error.WriteLine("[FAIL] $($_.Exception.Message)")
    exit 1
}
