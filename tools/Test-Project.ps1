#requires -Version 5.1
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$game = Join-Path $root 'Unreal\Bishan'
$config = Get-Content -LiteralPath "$game\Bishan.uproject" -Encoding UTF8 -Raw | ConvertFrom-Json
if ($config.EngineAssociation -ne '5.9') { throw 'Expected EngineAssociation 5.9.' }
foreach ($plugin in 'EditorScriptingUtilities','PythonScriptPlugin') {
    $enabled = @($config.Plugins | Where-Object { $_.Name -eq $plugin -and $_.Enabled -and 'Editor' -in $_.TargetAllowList })
    if ($enabled.Count -ne 1) { throw "Missing editor plugin: $plugin" }
}
$maps = Get-Content -LiteralPath "$game\Config\DefaultEngine.ini" -Encoding UTF8
if ($maps -match '^\s*SecurityToken\s*=\s*\S+') {
    throw 'Local Android File Server settings detected. Keep device credentials out of git.'
}
foreach ($name in 'EditorStartupMap','GameDefaultMap') {
    if ("$name=/Engine/Maps/Entry" -notin $maps) { throw "Update project and editor probe for $name." }
}
$workspace = Get-Content -LiteralPath "$root\Bishan.code-workspace" -Encoding UTF8 -Raw | ConvertFrom-Json
foreach ($action in 'Open','Check','Doctor','Compiler','Smoke','Package','Shipping') {
    $task = @($workspace.tasks.tasks | Where-Object { $_.label -eq "Bishan $action" })
    if ($task.Count -ne 1 -or $task[0].args[-1] -ne $action) { throw "Missing VS Code task: $action" }
}
foreach ($name in 'Bishan.ps1','Test-Design.ps1','Test-Project.ps1') {
    $errors = $null
    [void][Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot $name), [ref]$null, [ref]$errors)
    if ($errors.Count) { throw "PowerShell syntax in $name - $($errors[0].Message)" }
}
$documents = @('README.md','tools\README.md','docs\production\README.md','docs\production\gameplay.md','docs\production\art-direction.md','docs\production\references.md')
$count = 0
foreach ($doc in $documents) {
    $file = Join-Path $root $doc
    $text = [IO.File]::ReadAllText($file, [Text.UTF8Encoding]::new($false,$true))
    foreach ($match in [regex]::Matches($text, '\]\(([^)\r\n]+)\)')) {
        $url = $match.Groups[1].Value
        if ($url -match '^(https?://|#)') { continue }
        $relative = [uri]::UnescapeDataString(($url -split '[?#]')[0])
        $path = [IO.Path]::GetFullPath((Join-Path (Split-Path $file) $relative))
        if (!$path.StartsWith("$root\", [StringComparison]::OrdinalIgnoreCase) -or !(Test-Path -LiteralPath $path)) {
            throw "Broken local reference in $doc - $url"
        }
        $count++
    }
}
Write-Host "[OK] Project, editor plugins, VS Code tasks, script syntax and $count local references."
