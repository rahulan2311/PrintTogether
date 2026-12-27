param(
    [string]$ContainerName = "printtogether-mysql",
    [string]$BackupDir = "D:\PrintTogether\Backups",
    [int]$RetentionDays = 14
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $BackupDir "printtogether_$timestamp.sql"

Write-Host "Creating MySQL backup inside $outFile..."
docker exec $ContainerName sh -c 'mysqldump --single-transaction --routines --triggers -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' > $outFile
if ($LASTEXITCODE -ne 0) {
    Remove-Item -Force $outFile -ErrorAction SilentlyContinue
    throw "mysqldump failed with exit code $LASTEXITCODE"
}

$hash = (Get-FileHash -Path $outFile -Algorithm SHA256).Hash
"$hash  $(Split-Path $outFile -Leaf)" | Set-Content -Path "$outFile.sha256"

# Remove backups older than RetentionDays
$cutoff = (Get-Date).AddDays(-$RetentionDays)
Get-ChildItem -Path $BackupDir -Filter "printtogether_*.sql*" |
    Where-Object { $_.LastWriteTime -lt $cutoff } |
    Remove-Item -Force

Write-Host "Backup complete and SHA-256 checksum saved."
