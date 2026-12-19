$desktop = [Environment]::GetFolderPath("Desktop")
$targetPath = "C:\Users\Shehreyar\Downloads\project\citistone\release\win-unpacked\Citi Stone ERP.exe"
$workingDir = "C:\Users\Shehreyar\Downloads\project\citistone\release\win-unpacked"

$wsh = New-Object -ComObject WScript.Shell

# 1. User Desktop Shortcuts
@("Citi Stone ERP.lnk", "CITI STONE ERP.lnk") | ForEach-Object {
    $scPath = Join-Path $desktop $_
    $sc = $wsh.CreateShortcut($scPath)
    $sc.TargetPath = $targetPath
    $sc.WorkingDirectory = $workingDir
    $sc.IconLocation = "$targetPath,0"
    $sc.Description = "Citi Stone Properties & Construction Management ERP"
    $sc.Save()
}

# 2. User Start Menu Shortcut
$startMenu = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs"
$startScPath = Join-Path $startMenu "Citi Stone ERP.lnk"
$sc2 = $wsh.CreateShortcut($startScPath)
$sc2.TargetPath = $targetPath
$sc2.WorkingDirectory = $workingDir
$sc2.IconLocation = "$targetPath,0"
$sc2.Description = "Citi Stone Properties & Construction Management ERP"
$sc2.Save()

Write-Host "Shortcuts successfully updated for Desktop and Start Menu!"
