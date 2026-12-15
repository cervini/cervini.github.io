param(
    [string]$Browser
)

$ErrorActionPreference = 'Stop'

function Find-Browser {
    param([string]$Override)

    if ($Override) {
        if (Test-Path -LiteralPath $Override) { return (Resolve-Path -LiteralPath $Override).Path }
        $cmd = Get-Command $Override -ErrorAction SilentlyContinue
        if ($cmd) { return $cmd.Source }
        throw "Specified browser not found: $Override"
    }

    $candidates = @(
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
        "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
        "$env:ProgramFiles\BraveSoftware\Brave-Browser\Application\brave.exe",
        "$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
    )

    foreach ($path in $candidates) {
        if ($path -and (Test-Path -LiteralPath $path)) {
            return $path
        }
    }

    foreach ($name in @('msedge', 'chrome', 'chromium', 'google-chrome', 'brave')) {
        $cmd = Get-Command $name -ErrorAction SilentlyContinue
        if ($cmd) { return $cmd.Source }
    }

    throw "No Chromium-based browser (Edge, Chrome, or Brave) found. Pass -Browser <path> to specify one."
}

$browserPath = Find-Browser -Override $Browser
$repoRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$assetsDir = Join-Path $repoRoot 'assets'

$jobs = @(
    @{ Input = (Join-Path $PSScriptRoot 'cv-en.html'); Output = (Join-Path $assetsDir 'Simone-Cervini-CV-EN.pdf') },
    @{ Input = (Join-Path $PSScriptRoot 'cv-it.html'); Output = (Join-Path $assetsDir 'Simone-Cervini-CV-IT.pdf') }
)

Write-Host "Using browser: $browserPath"

$tempProfile = Join-Path ([System.IO.Path]::GetTempPath()) ("cv-pdf-" + [System.Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tempProfile -Force | Out-Null

try {
    foreach ($job in $jobs) {
        if (-not (Test-Path -LiteralPath $job.Input)) {
            throw "Missing input file: $($job.Input)"
        }

        $inputUri = [System.Uri]::new($job.Input).AbsoluteUri
        $argsList = @(
            '--headless',
            '--disable-gpu',
            '--no-first-run',
            '--no-default-browser-check',
            '--disable-extensions',
            '--no-pdf-header-footer',
            '--log-level=3',
            "`"--user-data-dir=$tempProfile`"",
            "`"--print-to-pdf=$($job.Output)`"",
            "`"$inputUri`""
        )

        $proc = Start-Process -FilePath $browserPath -ArgumentList $argsList -Wait -PassThru -NoNewWindow
        if ($proc.ExitCode -ne 0) {
            throw "Browser exited with code $($proc.ExitCode) while exporting $($job.Input)"
        }

        if (-not (Test-Path -LiteralPath $job.Output)) {
            throw "Expected output PDF was not created: $($job.Output)"
        }

        Write-Host "Exported: $($job.Output)"
    }
} finally {
    Remove-Item -LiteralPath $tempProfile -Recurse -Force -ErrorAction SilentlyContinue
}
