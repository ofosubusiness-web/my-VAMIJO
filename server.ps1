$basePath = Get-Location
$httpListener = New-Object System.Net.HttpListener
$httpListener.Prefixes.Add("http://localhost:8080/")
$httpListener.Start()

# WebSocket support
$wsListener = New-Object System.Net.WebSockets.WebSocketListener
$wsListener.Prefixes.Add("ws://localhost:8080/ws")
$wsListener.Start()

Write-Host "VAMIJO REAL-TIME SERVER LIVE! 🌐" -ForegroundColor Magenta
Write-Host "App: http://localhost:8080" -ForegroundColor Yellow
Write-Host "WebSocket connected for live updates!" -ForegroundColor Cyan

# Store connected WebSocket clients
$connectedClients = [System.Collections.ArrayList]::new()

# Broadcast message to all clients
function Broadcast-Message {
    param([string]$message)
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($message)
    foreach ($client in $connectedClients.Clone()) {
        if ($client.State -eq 'Open') {
            try { $client.SendAsync($bytes, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [System.Threading.CancellationToken]::None) | Out-Null }
            catch { $connectedClients.Remove($client) }
        }
    }
}

# Handle WebSocket connections in background
$wsTask = {
    while ($true) {
        $context = $wsListener.AcceptWebSocketAsync().Result
        $ws = $context.WebSocket
        $connectedClients.Add($ws) | Out-Null
        Write-Host "New client connected. Total: $($connectedClients.Count)" -ForegroundColor Green

        # Listen for messages from this client (optional)
        $buffer = New-Object byte[] 1024
        while ($ws.State -eq 'Open') {
            try {
                $result = $ws.ReceiveAsync($buffer, [System.Threading.CancellationToken]::None).Result
                if ($result.MessageType -eq 'Close') { $ws.CloseAsync('NormalClosure', '', [System.Threading.CancellationToken]::None) | Out-Null }
            } catch { break }
        }
        $connectedClients.Remove($ws) | Out-Null
    }
}
Start-Job -ScriptBlock $wsTask | Out-Null

# HTTP Server Loop
while ($httpListener.IsListening) {
    $context = $httpListener.GetContext()
    $req = $context.Request
    $res = $context.Response
    $path = $req.Url.AbsolutePath

    try {
        if ($path -eq "/" -or $path -eq "/index.html") {
            $content = Get-Content "$basePath\index.html" -Raw
            $res.ContentType = "text/html"
        }
        elseif ($path -eq "/styles.css") {
            $content = Get-Content "$basePath\styles.css" -Raw
            $res.ContentType = "text/css"
        }
        elseif ($path -eq "/manifest.json") {
            $content = Get-Content "$basePath\manifest.json" -Raw
            $res.ContentType = "application/manifest+json"
        }
        elseif ($path -eq "/service-worker.js") {
            $content = Get-Content "$basePath\service-worker.js" -Raw
            $res.ContentType = "application/javascript"
        }
        elseif ($path.StartsWith("/assets/icons/")) {
            $filePath = "$basePath$path"
            $content = Get-Content $filePath -Encoding Byte -Raw
            $res.ContentType = "image/png"
        }
        elseif ($path.StartsWith("/data/")) {
            $file = $path.Substring(1)
            if ($req.HttpMethod -eq "POST") {
                $reader = New-Object System.IO.StreamReader($req.InputStream)
                $body = $reader.ReadToEnd()
                $body | Out-File "$basePath\$file" -Encoding UTF8

                # BROADCAST NEW TRIP OR ACCEPTANCE
                if ($file -eq "data/activeTrips.json") {
                    $trips = $body | ConvertFrom-Json
                    $latest = $trips[-1]
                    if ($latest.status -eq "waiting") {
                        Broadcast-Message "{`"type`":`"new_trip`",`"trip`":$($latest | ConvertTo-Json -Compress)}"
                    } elseif ($latest.status -eq "accepted") {
                        Broadcast-Message "{`"type`":`"trip_accepted`",`"trip`":$($latest | ConvertTo-Json -Compress)}"
                    }
                }
                $content = "OK"
            } else {
                $content = Get-Content "$basePath\$file" -Raw
            }
            $res.ContentType = "application/json"
        }
        else {
            $content = "404"
            $res.StatusCode = 404
        }

        if ($res.ContentType -like "image/*") {
            $res.ContentLength64 = $content.Length
            $res.OutputStream.Write($content, 0, $content.Length)
        } else {
            $buffer = [Text.Encoding]::UTF8.GetBytes($content)
            $res.ContentLength64 = $buffer.Length
            $res.OutputStream.Write($buffer, 0, $buffer.Length)
        }
    }
    catch { }
    finally { $res.OutputStream.Close() }
}