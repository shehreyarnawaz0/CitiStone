$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = "C:\Users\Shehreyar\Downloads\project\citistone\release\win-unpacked\Citi Stone ERP.exe"
$psi.WorkingDirectory = "C:\Users\Shehreyar\Downloads\project\citistone\release\win-unpacked"
$psi.EnvironmentVariables.Remove("ELECTRON_RUN_AS_NODE")
$psi.UseShellExecute = $false
$psi.RedirectStandardError = $true
$psi.RedirectStandardOutput = $true
$proc = [System.Diagnostics.Process]::Start($psi)

$stdout = $proc.StandardOutput.ReadToEndAsync()
$stderr = $proc.StandardError.ReadToEndAsync()

$proc.WaitForExit(10000)

Write-Output "Exit status: $($proc.HasExited)"
if ($proc.HasExited) {
    Write-Output "Exit Code: $($proc.ExitCode)"
    Write-Output "STDOUT: $($stdout.Result)"
    Write-Output "STDERR: $($stderr.Result)"
} else {
    Write-Output "Still running with PID $($proc.Id)"
}
