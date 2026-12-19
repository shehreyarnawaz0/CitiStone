$targetExe = "C:\Users\Shehreyar\Downloads\project\citistone\release\win-unpacked\Citi Stone ERP.exe"
$targetDir = Split-Path -Path $targetExe

# Ensure ELECTRON_RUN_AS_NODE is completely stripped
Remove-Item Env:\ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
[Environment]::SetEnvironmentVariable("ELECTRON_RUN_AS_NODE", $null, "Process")

$proc = Start-Process -FilePath $targetExe -WorkingDirectory $targetDir -PassThru
Write-Output "Citi Stone ERP launched with PID: $($proc.Id) from $targetExe"
