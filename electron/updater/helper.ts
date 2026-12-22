import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export interface HelperOptions {
    appName: string;
    version: string;
    pid: number;
    installerPath: string;
    /** The app to start again. Always the running exe, so a custom install folder keeps working. */
    appPath: string;
    appArgs: string[];
}

const quote = (text: string) => `'${text.replace(/'/g, "''")}'`;

/**
 * PowerShell that waits for the app to exit, installs silently behind a small window,
 * then starts the app again, even when the installation failed.
 */
export function buildHelperScript(options: HelperOptions): string {
    const title = quote(`Installing ${options.appName} ${options.version}`);
    const failure = quote(`${options.appName} ${options.version} could not be installed. The app now reopens. Error code: `);
    return `
try { Wait-Process -Id ${options.pid} -Timeout 60 -ErrorAction Stop } catch { }
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$form = New-Object System.Windows.Forms.Form
$form.Text = ${title}
$form.TopMost = $true
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.ControlBox = $false
$form.ClientSize = New-Object System.Drawing.Size(380, 92)
$form.Font = New-Object System.Drawing.Font('Segoe UI', 9)
$label = New-Object System.Windows.Forms.Label
$label.Text = 'This takes about a minute. The app reopens by itself.'
$label.SetBounds(20, 18, 340, 20)
$bar = New-Object System.Windows.Forms.ProgressBar
$bar.Style = 'Marquee'
$bar.SetBounds(20, 48, 340, 18)
$form.Controls.AddRange(@($label, $bar))
$form.Show()
try {
    $installer = Start-Process -FilePath ${quote(options.installerPath)} -ArgumentList '--updated','/S' -PassThru
    $null = $installer.Handle
} catch { $installer = $null }
if ($installer) {
    while (-not $installer.HasExited) {
        [System.Windows.Forms.Application]::DoEvents()
        Start-Sleep -Milliseconds 50
    }
    $code = $installer.ExitCode
} else { $code = 'not started' }
Write-Output "Installer exit code: $code"
$form.Close()
if ($code -ne 0) {
    [System.Windows.Forms.MessageBox]::Show(${failure} + $code, ${quote(options.appName)}) | Out-Null
}
Start-Process -FilePath ${quote(options.appPath)} -ArgumentList ${options.appArgs.map(quote).join(',')}
`;
}

/** Writes the helper beside the downloaded installer and starts it. */
export function startHelper(options: HelperOptions): void {
    const folder = path.dirname(options.installerPath);
    const file = path.join(folder, 'install-update.ps1');
    const log = path.join(folder, 'install-update.log');
    // Windows PowerShell 5.1 reads a file without a BOM in the ANSI code page.
    fs.writeFileSync(
        file,
        `\uFEFFStart-Transcript -Path ${quote(log)} -Force | Out-Null\n${buildHelperScript(options)}Stop-Transcript | Out-Null\n`,
        'utf8',
    );
    // A detached powershell.exe gets no console and exits at once, so "start" opens it instead.
    const line = `start "" /min powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "${file}"`;
    spawn('cmd.exe', ['/d', '/s', '/c', `"${line}"`], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
        windowsVerbatimArguments: true,
    }).unref();
}
