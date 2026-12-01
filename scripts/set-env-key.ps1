# Saves a secret from your clipboard into .env.local. The value is never printed.
# Copy the key first, then run one of:
#   powershell -ExecutionPolicy Bypass -File scripts\set-env-key.ps1 DEEPSEEK_API_KEY
#   powershell -ExecutionPolicy Bypass -File scripts\set-env-key.ps1 SMTP_PASS
#   powershell -ExecutionPolicy Bypass -File scripts\set-env-key.ps1 SUPABASE_SERVICE_ROLE_KEY
param([Parameter(Mandatory)][ValidateSet('DEEPSEEK_API_KEY', 'SMTP_PASS', 'SUPABASE_SERVICE_ROLE_KEY')][string]$Name)
$shape = @{ # catches copying the wrong key
  DEEPSEEK_API_KEY          = 'sk-[A-Za-z0-9]{20,}'
  SMTP_PASS                 = 're_[A-Za-z0-9_]{10,}'
  SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_[A-Za-z0-9_\-]{10,}|eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+'
}[$Name]
$clip = "$(Get-Clipboard -Raw)" -replace '\s', '' # a key split across lines is still one key
if ($clip -notmatch "($shape)") {
  Write-Host "Your clipboard doesn't hold a $Name key. Copy it and run this again."
  exit 1
}
$key = $Matches[1] # tolerates extra text copied around the key
$path = Join-Path $PSScriptRoot '..\.env.local'
$found = $false
$lines = @(Get-Content $path | ForEach-Object {
  if ($_ -match "^$Name=") { $found = $true; "$Name=$key" } else { $_ }
})
if (-not $found) { $lines += "$Name=$key" }
Set-Content -Path $path -Value $lines -Encoding ascii
Set-Clipboard -Value ' ' # don't leave the key sitting in the clipboard
Write-Host "Saved $Name to .env.local ($($key.Length) characters)."
