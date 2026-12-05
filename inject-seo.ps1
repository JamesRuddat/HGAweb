# inject-seo.ps1
$BaseUrl = "https://nhga.netlify.app"
$DefaultImage = "$BaseUrl/assets/HGA/CAP%20HG%20Colored%20Emblem.png"
$DefaultDesc = "Civil Air Patrol Honor Guard Academy training guide, drill manuals, uniform standards, and ceremonial protocols."
$RootPath = (Get-Location).Path

# Parse title -> href pairs directly from /js/nav-data.js
$TitleMap = @{ "/index" = "Civil Air Patrol Honor Guard Repository" }
$NavFile = Join-Path $RootPath "js\nav-data.js"
if (Test-Path $NavFile) {
    $NavText = Get-Content $NavFile -Raw
    $Matches = [regex]::Matches($NavText, 'title:\s*"([^"]+)"\s*,\s*href:\s*"([^"]+)"')
    foreach ($m in $Matches) {
        $TitleMap[$m.Groups[2].Value] = "$($m.Groups[1].Value) | CAP Honor Guard"
    }
}

# Loop through all .html files
Get-ChildItem -Path $RootPath -Recurse -Filter "*.html" | ForEach-Object {
    $FullPath = $_.FullName
    $WebPath = $FullPath.Substring($RootPath.Length).Replace("\", "/") -replace '\.html$', ''
    $PageUrl = if ($WebPath -eq "/index") { "$BaseUrl/" } else { "$BaseUrl$WebPath" }

    $OriginalHtml = Get-Content $FullPath -Raw -Encoding UTF8
    $HadExistingSeo = $OriginalHtml -match '<!-- AUTO-SEO-START -->[\s\S]*?<!-- AUTO-SEO-END -->'

    # Remove previous auto-injected block if re-running
    $Html = [regex]::Replace($OriginalHtml, '<!-- AUTO-SEO-START -->[\s\S]*?<!-- AUTO-SEO-END -->\s*', '')

    # Get <title> or fallback to nav-data.js
    $TitleMatch = [regex]::Match($Html, '<title>(.*?)</title>', 'IgnoreCase')
    $PageTitle = if ($TitleMatch.Success -and $TitleMatch.Groups[1].Value -ne "FILL ME IN") {
        $TitleMatch.Groups[1].Value
    } elseif ($TitleMap.ContainsKey($WebPath)) {
        $TitleMap[$WebPath]
    } else {
        "Civil Air Patrol Honor Guard"
    }

    # Get first <p> inside .main-content for description
    $PMatch = [regex]::Match($Html, '<article class="main-content">[\s\S]*?<p>([\s\S]*?)</p>', 'IgnoreCase')
    $CleanText = if ($PMatch.Success) {
        $RawText = [regex]::Replace($PMatch.Groups[1].Value, '<[^>]+>', '')
        ([System.Net.WebUtility]::HtmlDecode($RawText) -replace '\s+', ' ').Trim()
    } else { "" }

    $Description = if ($CleanText.Length -gt 155) {
        $CleanText.Substring(0, 155) + "..."
    } elseif ($CleanText.Length -gt 0) {
        $CleanText
    } else {
        $DefaultDesc
    }

    $SafeTitle = $PageTitle.Replace('"', '&quot;')
    $SafeDesc = $Description.Replace('"', '&quot;')

    if ($WebPath -like "*template*") {
        $SeoBlock = @"
<!-- AUTO-SEO-START -->
  <meta name="robots" content="noindex, follow">
  <!-- AUTO-SEO-END -->
"@
    } else {
        $SeoBlock = @"
<!-- AUTO-SEO-START -->
  <meta name="description" content="$SafeDesc">
  <link rel="canonical" href="$PageUrl">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Civil Air Patrol Honor Guard">
  <meta property="og:title" content="$SafeTitle">
  <meta property="og:description" content="$SafeDesc">
  <meta property="og:url" content="$PageUrl">
  <meta property="og:image" content="$DefaultImage">
  <meta name="twitter:card" content="summary">
  <!-- AUTO-SEO-END -->
"@
    }

    $NewHtml = $Html -replace '</head>', "  $SeoBlock`n</head>"

    if ($NewHtml -ceq $OriginalHtml) {
        Write-Host "Unchanged: $WebPath" -ForegroundColor DarkGray
    } elseif ($HadExistingSeo) {
        Set-Content -Path $FullPath -Value $NewHtml -Encoding UTF8 -NoNewline
        Write-Host "Edited: $WebPath" -ForegroundColor Yellow
    } else {
        Set-Content -Path $FullPath -Value $NewHtml -Encoding UTF8 -NoNewline
        Write-Host "Added: $WebPath" -ForegroundColor Green
    }
}