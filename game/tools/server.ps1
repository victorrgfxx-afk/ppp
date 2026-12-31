# Poiana Campina - serverul local al jocului pentru Windows, fara nimic de instalat (PowerShell 5.1 e in orice Windows
# 10 / 11). Dublu-click pe PORNESTE-JOCUL.bat, sau din terminal:
#   powershell -ExecutionPolicy Bypass -File tools\server.ps1 [-Port 8765] [-NoBrowser]
# Raspunde doar acestui calculator (127.0.0.1; socket simplu, nu http.sys: nu cere drepturi de administrator) si nu
# lasa browserul sa tina fisiere vechi: ce modifici in src se vede la reincarcarea paginii (F5).
# (ASCII only: PowerShell 5.1 reads a script without a BOM as ANSI. No syntax newer than 5.1.)
# (-Page '?export', din EXPORTA-3D.bat: pagina cu exportul pentru Blender si Unreal, V137)
param([int]$Port = 8765, [switch]$NoBrowser, [string]$Page = '')
$ErrorActionPreference = 'Stop'
$sep = [IO.Path]::DirectorySeparatorChar
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\', '/')

# the types a browser insists on (a module script served as text/plain is refused)
$mime = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'; '.txt' = 'text/plain; charset=utf-8'; '.md' = 'text/plain; charset=utf-8'
  '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'
  '.mp3' = 'audio/mpeg'; '.ogg' = 'audio/ogg'; '.wav' = 'audio/wav'; '.wasm' = 'application/wasm'; '.glb' = 'model/gltf-binary'; '.gltf' = 'model/gltf+json'
}

function Send-Head($stream, [string]$status, [string]$type, [long]$length) {
  $head = "HTTP/1.1 $status`r`nContent-Type: $type`r`nContent-Length: $length`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
  $b = [Text.Encoding]::ASCII.GetBytes($head)
  $stream.Write($b, 0, $b.Length)
}

# one request, one answer (the connection is closed after it)
function Send-Reply($client) {
  $stream = $client.GetStream()
  $stream.ReadTimeout = 3000; $stream.WriteTimeout = 60000
  $buf = New-Object byte[] 32768
  $len = 0; $text = ''
  while ($text.IndexOf("`r`n`r`n") -lt 0) {
    if ($len -ge $buf.Length) { Send-Head $stream '431 Request Header Fields Too Large' 'text/plain' 0; return }
    $n = $stream.Read($buf, $len, $buf.Length - $len)
    if ($n -le 0) { return }
    $len += $n
    $text = [Text.Encoding]::ASCII.GetString($buf, 0, $len)
  }
  $line = $text.Substring(0, $text.IndexOf("`r`n")).Split(' ')
  $method = $line[0]
  if ($line.Length -lt 2 -or ($method -ne 'GET' -and $method -ne 'HEAD')) { Send-Head $stream '405 Method Not Allowed' 'text/plain' 0; return }
  $path = [Uri]::UnescapeDataString($line[1].Split('?')[0].Split('#')[0])
  if ($path.EndsWith('/')) { $path += 'index.html' }
  $full = [IO.Path]::GetFullPath($root + $sep + $path.TrimStart('/').Replace('/', $sep))
  # (only what is inside the game's folder)
  if (-not $full.StartsWith($root + $sep, [StringComparison]::OrdinalIgnoreCase)) { Send-Head $stream '403 Forbidden' 'text/plain' 0; return }
  if (-not [IO.File]::Exists($full)) { Send-Head $stream '404 Not Found' 'text/plain' 0; if ($path -ne '/favicon.ico') { Write-Host "  404  $path" -ForegroundColor Yellow }; return }
  $type = $mime[[IO.Path]::GetExtension($full).ToLowerInvariant()]
  if (-not $type) { $type = 'application/octet-stream' }
  $file = [IO.File]::Open($full, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
  try {
    Send-Head $stream '200 OK' $type $file.Length
    if ($method -eq 'GET') { $file.CopyTo($stream, 262144) }
    $stream.Flush()
  } finally { $file.Dispose() }
}

# the first free port from the one asked for
$listener = $null
for ($p = $Port; $p -lt $Port + 10 -and -not $listener; $p++) {
  try { $l = New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Loopback), $p; $l.Start(128); $listener = $l; $Port = $p } catch { }
}
if (-not $listener) { Write-Host "Nu gasesc un port liber de la $Port in sus." -ForegroundColor Red; exit 1 }

$url = "http://127.0.0.1:$Port/$Page"
Write-Host ''
Write-Host '  Poiana Campina ruleaza local la:  ' -NoNewline; Write-Host $url -ForegroundColor Green
Write-Host '  Prima incarcare construieste toata harta si dureaza: asteapta ecranul de start.'
Write-Host '  Lasa fereastra aceasta deschisa cat te joci. O inchizi (sau Ctrl+C) cand ai terminat.'
Write-Host ''
if (-not $NoBrowser) { try { Start-Process $url } catch { Write-Host "  Deschide in browser: $url" } }

# one thread, many sockets: a browser opens some ahead of time and leaves them silent - those just wait their turn
$open = New-Object Collections.ArrayList
try {
  while ($true) {
    $busy = $false
    while ($listener.Pending()) { [void]$open.Add($listener.AcceptTcpClient()); $busy = $true }
    for ($i = $open.Count - 1; $i -ge 0; $i--) {
      $c = $open[$i]; $done = $false
      try {
        if ($c.Available -gt 0) { Send-Reply $c; $done = $true }
        elseif ($c.Client.Poll(0, [Net.Sockets.SelectMode]::SelectRead) -and $c.Available -eq 0) { $done = $true }   # (closed by the browser)
      } catch { $done = $true }
      if ($done) { try { $c.Close() } catch { }; $open.RemoveAt($i); $busy = $true }
    }
    if (-not $busy) { Start-Sleep -Milliseconds 2 }
  }
} finally { $listener.Stop() }
