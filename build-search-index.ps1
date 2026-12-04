# build-search-index.ps1
$RootPath = (Get-Location).Path
$Index = @()

Get-ChildItem -Path $RootPath -Recurse -Filter "*.html" | ForEach-Object {
    $FullPath = $_.FullName
    $WebPath = $FullPath.Substring($RootPath.Length).Replace("\", "/")

    # Skip unfinished template pages
    if ($WebPath -like "*template*") { return }

    $CleanUrl = if ($WebPath -eq "/index.html") { "/" } else { $WebPath -replace '\.html$', '' }
    $Html = Get-Content $FullPath -Raw -Encoding UTF8

    # Extract page title
    $TitleMatch = [regex]::Match($Html, '<h1[^>]*>(.*?)</h1>', 'IgnoreCase')
    $PageTitle = if ($TitleMatch.Success) {
        ([regex]::Replace($TitleMatch.Groups[1].Value, '<[^>]+>', '') -replace '\s+', ' ').Trim()
    } else {
        $TitleTag = [regex]::Match($Html, '<title>(.*?)</title>', 'IgnoreCase')
        if ($TitleTag.Success) { $TitleTag.Groups[1].Value.Trim() } else { $CleanUrl }
    }

    # Extract article text
    $ArticleMatch = [regex]::Match($Html, '<article class="main-content">([\s\S]*?)</article>', 'IgnoreCase')
    $RawBody = if ($ArticleMatch.Success) { $ArticleMatch.Groups[1].Value } else { $Html }
    $PlainText = ([regex]::Replace($RawBody, '<[^>]+>', ' ') -replace '\s+', ' ').Trim()

    $Index += [PSCustomObject]@{
        title = $PageTitle
        url   = $CleanUrl
        text  = $PlainText
    }
}

$Json = $Index | ConvertTo-Json -Depth 3
Set-Content -Path (Join-Path $RootPath "search-index.json") -Value $Json -Encoding UTF8
Write-Host "Built search-index.json with $($Index.Count) pages." -ForegroundColor Green