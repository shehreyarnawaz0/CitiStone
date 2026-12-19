$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = "C:\Users\Shehreyar\Downloads\project\citistone\release\win-unpacked\Citi Stone ERP.exe"
$psi.WorkingDirectory = "C:\Users\Shehreyar\Downloads\project\citistone\release\win-unpacked"
$psi.UseShellExecute = $false
$psi.RedirectStandardError = $true
$psi.RedirectStandardOutput = $true
if ($psi.EnvironmentVariables.ContainsKey("ELECTRON_RUN_AS_NODE")) {
    $psi.EnvironmentVariables.Remove("ELECTRON_RUN_AS_NODE")
}
$proc = [System.Diagnostics.Process]::Start($psi)
$exited = $proc.WaitForExit(10000)
if ($exited) {
    Write-Output "EXITED with code: $($proc.ExitCode)"
    Write-Output "ERR: $($proc.StandardError.ReadToEnd())"
    Write-Output "OUT: $($proc.StandardOutput.ReadToEnd())"
} else {
    Write-Output "STILL RUNNING PID: $($proc.Id)"
}
