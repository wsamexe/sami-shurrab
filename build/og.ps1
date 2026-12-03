# Regenerates assets/og-image.png (1200x630 share card) from build/og.html with headless Chrome.
$site = Split-Path $PSScriptRoot -Parent
$logo = Get-Content (Join-Path $PSScriptRoot 'logo-inline.html') -Raw -Encoding UTF8
$html = (Get-Content (Join-Path $PSScriptRoot 'og.html') -Raw -Encoding UTF8).Replace('%%LOGO_INLINE%%', $logo)
$render = Join-Path $PSScriptRoot 'og.render.html'
[IO.File]::WriteAllText($render, $html, (New-Object Text.UTF8Encoding $false))
$out = Join-Path $site 'assets\og-image.png'
$src = 'file:///' + $render.Replace([string][char]92, '/').Replace(' ', '%20')
if (Test-Path $out) { Remove-Item $out }
$prof = Join-Path $env:TEMP 'og-chrome-profile'
Start-Process 'C:\Program Files\Google\Chrome\Application\chrome.exe' -ArgumentList @('--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run',"--user-data-dir=`"$prof`"",'--window-size=1200,630','--virtual-time-budget=8000',"--screenshot=`"$out`"",$src) -Wait -WindowStyle Hidden
if (Test-Path $out) { Write-Host "wrote $out ($((Get-Item $out).LastWriteTime))" } else { Write-Host "no image written" }
