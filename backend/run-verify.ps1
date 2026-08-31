# One-shot verification: start mongod, seed, start server, run API tests, cleanup.
$ErrorActionPreference = "Continue"
$root = "D:\WORKING\SMUFTECH\MERN_CRM\backend"
$mongod = "C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe"

Write-Host "Starting mongod..."
$mongo = Start-Process -FilePath $mongod -ArgumentList "--dbpath","$root\data","--port","27017" -PassThru -WindowStyle Hidden

# Wait for MongoDB to accept connections
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Milliseconds 500
  $t = Test-NetConnection -ComputerName 127.0.0.1 -Port 27017 -InformationLevel Quiet -WarningAction SilentlyContinue
  if ($t) { $ready = $true; break }
}
if (-not $ready) { Write-Host "MONGODB_FAILED_TO_START"; Stop-Process -Id $mongo.Id -Force -ErrorAction SilentlyContinue; exit 1 }
Write-Host "MongoDB ready."

Set-Location $root
Write-Host "`n--- SEEDING ---"
node seed/seed.js
if ($LASTEXITCODE -ne 0) { Write-Host "SEED_FAILED"; Stop-Process -Id $mongo.Id -Force; exit 1 }

Write-Host "`n--- STARTING SERVER ---"
$server = Start-Process -FilePath "node" -ArgumentList "server.js" -PassThru -WindowStyle Hidden -WorkingDirectory $root -RedirectStandardOutput "$root\server.log" -RedirectStandardError "$root\server-err.log"

$serverReady = $false
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Milliseconds 500
  $t = Test-NetConnection -ComputerName 127.0.0.1 -Port 5000 -InformationLevel Quiet -WarningAction SilentlyContinue
  if ($t) { $serverReady = $true; break }
}
if (-not $serverReady) {
  Write-Host "SERVER_FAILED_TO_START - server.log:"
  Get-Content "$root\server.log" -ErrorAction SilentlyContinue
  Write-Host "server-err.log:"
  Get-Content "$root\server-err.log" -ErrorAction SilentlyContinue
  Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
  Stop-Process -Id $mongo.Id -Force -ErrorAction SilentlyContinue
  exit 1
}
Write-Host "Server ready."

Write-Host "`n--- RUNNING API TESTS ---"
node test-api.js
$testResult = $LASTEXITCODE

Write-Host "`n--- CLEANUP ---"
Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
Stop-Process -Id $mongo.Id -Force -ErrorAction SilentlyContinue
Write-Host "Done. Test exit code: $testResult"
exit $testResult
