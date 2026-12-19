$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = "C:\Users\Shehreyar\Downloads\project\citistone\release\win-unpacked\Citi Stone ERP.exe"
$psi.WorkingDirectory = "C:\Users\Shehreyar\Downloads\project\citistone\release\win-unpacked"
$psi.UseShellExecute = $false
$psi.RedirectStandardError = $true
$psi.RedirectStandardOutput = $true
$psi.EnvironmentVariables.Remove('ELECTRON_RUN_AS_NODE')
$proc = [System.Diagnostics.Process]::Start($psi)
Start-Sleep -Seconds 5
Write-Output "HasExited: $($proc.HasExited)"
if ($proc.HasExited) {
    Write-Output "ExitCode: $($proc.ExitCode)"
    Write-Output "Stderr: $($proc.StandardError.ReadToEnd())"
    Write-Output "Stdout: $($proc.StandardOutput.ReadToEnd())"
} else {
    Write-Output "Still running with PID: $($proc.Id)"
}
