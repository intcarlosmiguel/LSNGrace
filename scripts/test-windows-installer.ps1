$ErrorActionPreference = 'Stop'
$setup = (Get-ChildItem release/LSNGrace-Setup-*-x64.exe | Select-Object -First 1).FullName
if (-not $setup) { throw 'Instalador não encontrado.' }
$root = Join-Path $env:RUNNER_TEMP ('lsngrace-install-' + [guid]::NewGuid())
$install = Join-Path $root 'app'
$helper = $null
$orphan = $null

function Install-App {
    $process = Start-Process $setup -ArgumentList "/S --currentuser /D=$install" -PassThru
    if (-not $process.WaitForExit(120000)) {
        Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
        throw 'Instalador ficou preso aguardando fechar um aplicativo.'
    }
    if ($process.ExitCode -ne 0) { throw "Instalador terminou com código $($process.ExitCode)." }
    if (-not (Test-Path "$install/resources/app.asar")) { throw 'Aplicativo não foi instalado.' }
}

function New-BackgroundExecutable($directory, $name) {
    New-Item -ItemType Directory -Force $directory | Out-Null
    $source = Join-Path $directory 'probe.cs'
    Set-Content $source 'class Probe { static void Main() { System.Threading.Thread.Sleep(180000); } }'
    $binary = Join-Path $directory $name
    & "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /target:winexe "/out:$binary" $source
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar o processo de teste.' }
    return $binary
}

try {
    New-Item -ItemType Directory -Force $root | Out-Null
    Install-App
    Write-Host 'PASS: instalação com aplicativo fechado'

    # This sibling directory starts with $install but is not the application.
    # The upstream StartsWith($INSTDIR) check incorrectly detects and kills it.
    $binary = New-BackgroundExecutable "$install-other" 'UnrelatedProbe.exe'
    $helper = Start-Process $binary -PassThru
    Install-App
    $helper.Refresh()
    if ($helper.HasExited) { throw 'O instalador encerrou um processo que não pertence ao LSNGrace.' }
    Write-Host 'PASS: reinstalação ignora processo de outra pasta com prefixo igual'

    $binary = New-BackgroundExecutable (Join-Path $root 'orphan') 'LSNGrace.exe'
    $orphan = Start-Process $binary -PassThru
    Install-App
    if (-not $orphan.WaitForExit(10000)) { throw 'Processo do LSNGrace sem janela não foi encerrado.' }
    Write-Host 'PASS: reinstalação encerra processo do LSNGrace sem janela'

    # Exercise the real Electron close-window path, including renderer processes.
    $env:ELECTRON_ENABLE_LOGGING = '1'
    $app = Start-Process "$install/LSNGrace.exe" -PassThru -RedirectStandardOutput "$root/app.stdout.log" -RedirectStandardError "$root/app.stderr.log"
    $title = [System.Net.WebUtility]::HtmlDecode(([regex]::Match((Get-Content index.html -Raw), '<title>(.*?)</title>')).Groups[1].Value)
    $deadline = (Get-Date).AddSeconds(45)
    do {
        Start-Sleep -Milliseconds 500
        $app.Refresh()
        if ($app.HasExited) { throw 'Aplicativo encerrou antes de abrir a janela.' }
    } while (($app.MainWindowHandle -eq 0 -or $app.MainWindowTitle -ne $title) -and (Get-Date) -lt $deadline)
    if ($app.MainWindowTitle -ne $title) { throw "Interface não ficou pronta: $($app.MainWindowTitle)" }
    if (-not $app.CloseMainWindow()) { throw 'Não foi possível fechar a janela do aplicativo.' }
    if (-not $app.WaitForExit(15000)) { throw 'Processo principal continuou aberto após fechar a janela.' }
    $deadline = (Get-Date).AddSeconds(15)
    do {
        $remaining = @(Get-CimInstance Win32_Process -Filter "Name = 'LSNGrace.exe'" |
            Where-Object { $_.ExecutablePath -eq "$install\LSNGrace.exe" })
        if ($remaining.Count -eq 0) { break }
        Start-Sleep -Milliseconds 250
    } while ((Get-Date) -lt $deadline)
    if ($remaining.Count) { throw 'Processos Electron ficaram abertos após fechar a janela.' }
    Install-App
    Write-Host 'PASS: fechar janela encerra todos os processos e permite reinstalar'
} catch {
    foreach ($log in @("$root/app.stdout.log", "$root/app.stderr.log")) {
        if (Test-Path $log) { Get-Content $log -Tail 80 | Write-Host }
    }
    throw
} finally {
    foreach ($process in @($helper, $orphan)) {
        if ($process) { Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue }
    }
    Get-CimInstance Win32_Process -Filter "Name = 'LSNGrace.exe'" |
        Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($root + '\') } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    if (Test-Path "$install/Uninstall LSNGrace.exe") {
        $uninstaller = Start-Process "$install/Uninstall LSNGrace.exe" -ArgumentList '/S' -PassThru
        $null = $uninstaller.WaitForExit(30000)
    }
    Remove-Item $root -Recurse -Force -ErrorAction SilentlyContinue
}
