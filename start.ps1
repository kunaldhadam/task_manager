$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  throw 'Docker is required. Install Docker Desktop, start it, and run this script again.'
}

& docker compose version
if ($LASTEXITCODE -ne 0) {
  throw 'Docker Compose is unavailable. Install or update Docker Desktop and try again.'
}

& docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw 'Docker Desktop is installed but not running. Start it and run this script again.'
}

$envPath = Join-Path $PSScriptRoot '.env'
$envContent = if (Test-Path -LiteralPath $envPath) {
  [System.IO.File]::ReadAllText($envPath)
} else {
  ''
}
$passwordEntry = $envContent -split "`r?`n" |
  Where-Object { $_ -match '^\s*POSTGRES_PASSWORD\s*=' } |
  Select-Object -First 1

if ($null -ne $passwordEntry) {
  $passwordValue = ($passwordEntry -replace '^\s*POSTGRES_PASSWORD\s*=\s*', '').Trim().Trim('"').Trim("'")
  if ([string]::IsNullOrWhiteSpace($passwordValue)) {
    throw 'POSTGRES_PASSWORD is empty in .env. Set a non-empty local password and rerun.'
  }
} else {
  $randomBytes = New-Object byte[] 24
  $randomGenerator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $randomGenerator.GetBytes($randomBytes)
  } finally {
    $randomGenerator.Dispose()
  }
  $passwordValue = ([System.BitConverter]::ToString($randomBytes)).Replace('-', '').ToLowerInvariant()

  if ($envContent.Length -gt 0 -and -not $envContent.EndsWith("`n") -and -not $envContent.EndsWith("`r")) {
    $envContent += "`r`n"
  }
  $envContent += "POSTGRES_PASSWORD=$passwordValue`r`n"
  [System.IO.File]::WriteAllText(
    $envPath,
    $envContent,
    (New-Object System.Text.UTF8Encoding($false))
  )
  Write-Host 'Created a local .env file with a generated PostgreSQL password.'
}

& docker compose up --build --detach
if ($LASTEXITCODE -ne 0) {
  throw 'Docker Compose failed to start the application. Review the error above.'
}

$deadline = [DateTime]::UtcNow.AddMinutes(3)
$ready = $false
$lastReadinessError = 'The services are still starting.'
while ([DateTime]::UtcNow -lt $deadline) {
  try {
    $apiHealth = Invoke-RestMethod -Uri 'http://localhost:5000/api/health' -TimeoutSec 3
    if ($apiHealth.data.status -ne 'ok') {
      throw 'The API health endpoint did not report a healthy database.'
    }

    $uiResponse = Invoke-WebRequest -Uri 'http://localhost:5173' -TimeoutSec 3 -UseBasicParsing
    if ($uiResponse.StatusCode -eq 200) {
      $ready = $true
      break
    }
    $lastReadinessError = "The frontend returned HTTP $($uiResponse.StatusCode)."
  } catch {
    $lastReadinessError = $_.Exception.Message
  }
  Start-Sleep -Seconds 3
}

if (-not $ready) {
  Write-Host 'Application logs:'
  & docker compose logs --tail 80
  throw "Task Manager did not become ready within 3 minutes. Last check: $lastReadinessError"
}

Write-Host 'Task Manager is ready at http://localhost:5173'
Write-Host 'Stop the application with: docker compose down'
Start-Process 'http://localhost:5173'
