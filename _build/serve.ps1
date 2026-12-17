param([string]$Root, [int]$Port = 8765)
$types = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css'; '.js'='application/javascript'; '.svg'='image/svg+xml'; '.xml'='application/xml'; '.txt'='text/plain' }
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
$l.Start()
"Serving $Root on http://localhost:$Port/"
while ($l.IsListening) {
  $ctx = $l.GetContext()
  $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
  if ($path -eq '') { $path = 'index.html' }
  $file = Join-Path $Root $path
  if ((Test-Path $file -PathType Leaf) -and ([IO.Path]::GetFullPath($file).StartsWith([IO.Path]::GetFullPath($Root)))) {
    $bytes = [IO.File]::ReadAllBytes($file)
    $ext = [IO.Path]::GetExtension($file)
    $ctx.Response.ContentType = if ($types[$ext]) { $types[$ext] } else { 'application/octet-stream' }
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
  } else {
    # Like most hosts: serve the site's 404.html with a 404 status
    $ctx.Response.StatusCode = 404
    $nf = Join-Path $Root '404.html'
    if (Test-Path $nf) { $bytes = [IO.File]::ReadAllBytes($nf); $ctx.Response.ContentType = $types['.html']; $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length) }
  }
  $ctx.Response.Close()
}
