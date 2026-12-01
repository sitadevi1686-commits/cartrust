# Saves the Supabase secret key from your clipboard into .env.local. The key is never printed.
# Copy the sb_secret_... key in Supabase first, then run:
#   powershell -ExecutionPolicy Bypass -File scripts\set-supabase-key.ps1
$clip = "$(Get-Clipboard -Raw)" -replace '\s', '' # a key split across lines is still one key
if ($clip -notmatch '(sb_secret_[A-Za-z0-9_\-]{10,}|eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+)') {
  Write-Host "Your clipboard doesn't hold a Supabase secret key (it should start with sb_secret_). Copy it in Supabase (in Chrome) and run this again."
  exit 1
}
$key = $Matches[1] # tolerates extra text copied around the key
$path = Join-Path $PSScriptRoot '..\.env.local'
$found = $false
$lines = Get-Content $path | ForEach-Object {
  if ($_ -match '^SUPABASE_SERVICE_ROLE_KEY=') { $found = $true; "SUPABASE_SERVICE_ROLE_KEY=$key" } else { $_ }
}
if (-not $found) { $lines += "SUPABASE_SERVICE_ROLE_KEY=$key" }
Set-Content -Path $path -Value $lines -Encoding ascii
Set-Clipboard -Value ' ' # don't leave the key sitting in the clipboard
Write-Host "Saved the Supabase secret key to .env.local ($($key.Length) characters)."
