param([string]$Src, [string]$Out)
# Builds every page in $Src (except _layout.html) into $Out using the shared layout.
# New pages and blog posts are picked up automatically: just add a file to _build/src.
$utf8 = New-Object System.Text.UTF8Encoding($false)
$layout = [IO.File]::ReadAllText((Join-Path $Src '_layout.html'), $utf8)
$pages = Get-ChildItem (Join-Path $Src '*.html') | Where-Object { $_.Name -ne '_layout.html' } | ForEach-Object { $_.BaseName }
$noindex = @()
foreach ($p in $pages) {
  $raw = [IO.File]::ReadAllText((Join-Path $Src "$p.html"), $utf8)
  $title = [regex]::Match($raw, '<!--TITLE:\s*(.*?)-->').Groups[1].Value.Trim()
  $desc  = [regex]::Match($raw, '<!--DESC:\s*(.*?)-->').Groups[1].Value.Trim()
  $url   = [regex]::Match($raw, '<!--URL:\s*(.*?)-->').Groups[1].Value.Trim()
  # Optional: <!--ROBOTS: noindex, follow--> keeps a page out of Google and the sitemap
  $robotsM = [regex]::Match($raw, '<!--ROBOTS:\s*(.*?)-->')
  $robots = if ($robotsM.Success) { $robotsM.Groups[1].Value.Trim() } else { 'index, follow' }
  if ($robots -like '*noindex*') { $noindex += $p }
  # Optional: <!--BASE:/--> makes relative links work from any URL (used by the 404 page)
  $baseM = [regex]::Match($raw, '<!--BASE:\s*(.*?)-->')
  $base = if ($baseM.Success) { "`n  <base href=`"$($baseM.Groups[1].Value.Trim())`">" } else { '' }
  $schemaM = [regex]::Match($raw, '<!--SCHEMA:?(.*?)-->', 'Singleline')
  $schema = $schemaM.Groups[1].Value.TrimEnd()
  $body = $raw.Substring($schemaM.Index + $schemaM.Length).TrimStart("`r","`n")
  $titleEsc = $title.Replace('&','&amp;')
  $descEsc = $desc.Replace('&','&amp;')
  $html = $layout.Replace('{{TITLE}}', $titleEsc).Replace('{{DESC}}', $descEsc).Replace('{{URL}}', $url).Replace('{{SCHEMA}}', $schema).Replace('{{BODY}}', $body.TrimEnd()).Replace('{{ROBOTS}}', $robots).Replace('{{BASE}}', $base)
  # Mark the current menu item. Blog posts (blog-*.html) highlight "Blog".
  $html = [regex]::Replace($html, '\{\{CUR:([a-z0-9-]+)\}\}', {
    param($m)
    $q = $m.Groups[1].Value
    if ($q -eq $p -or ($q -eq 'blog' -and $p -like 'blog-*')) { ' aria-current="page"' } else { '' }
  })
  [IO.File]::WriteAllText((Join-Path $Out "$p.html"), $html, $utf8)
  "built $p.html"
}

# Sitemap: every built page (home first)
$base = 'https://www.reanel.co.uk/'
$locs = @('index') + @($pages | Where-Object { $_ -ne 'index' -and $noindex -notcontains $_ } | Sort-Object) | ForEach-Object {
  $path = if ($_ -eq 'index') { '' } else { "$_.html" }
  "  <url><loc>$base$path</loc></url>"
}
$xml = "<?xml version=`"1.0`" encoding=`"UTF-8`"?>`n<urlset xmlns=`"http://www.sitemaps.org/schemas/sitemap/0.9`">`n" + ($locs -join "`n") + "`n</urlset>`n"
[IO.File]::WriteAllText((Join-Path $Out 'sitemap.xml'), $xml, $utf8)
"built sitemap.xml ($($locs.Count) pages; left out as noindex: $($noindex -join ', '))"

# Remind about unfinished personal details (hidden HTML comments, never shown on the page)
$todos = Select-String -Path (Join-Path $Src '*.html') -Pattern 'REANEL-TODO'
if ($todos) { "
$($todos.Count) REANEL-TODO notes still to fill in:"; $todos | ForEach-Object { "  $($_.Filename):$($_.LineNumber)" } }
