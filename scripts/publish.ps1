param(
  [string]$RepoName = "undang",
  [string]$VercelProject = "undang-lang"
)

$ErrorActionPreference = "Stop"

Write-Host "1. Memeriksa status pengujian dan build..."
npm test
if ($LASTEXITCODE -ne 0) { throw "Pengujian gagal." }
npm run build
if ($LASTEXITCODE -ne 0) { throw "Build gagal." }

Write-Host "2. Memeriksa autentikasi GitHub CLI..."
gh auth status
if ($LASTEXITCODE -ne 0) {
  throw "Belum login GitHub CLI. Jalankan terlebih dahulu: gh auth login -h github.com -w"
}

Write-Host "3. Membuat / mendorong repositori ke GitHub (Ilmialfa/$RepoName)..."
$repoExists = $true
try {
  gh repo view "Ilmialfa/$RepoName" 1>$null 2>$null
  if ($LASTEXITCODE -ne 0) { $repoExists = $false }
} catch {
  $repoExists = $false
}

if (-not $repoExists) {
  gh repo create "Ilmialfa/$RepoName" --public --source=. --remote=origin --push --description "Bahasa spesifikasi formal, pemeriksa model logika deontik, dan kompilator kontrak hukum Indonesia (.udg)."
} else {
  if (-not (git remote | Select-String -Pattern "^origin$")) {
    git remote add origin "https://github.com/Ilmialfa/$RepoName.git"
  }
  git push -u origin main
}

Write-Host "4. Men-deploy produksi statis ke Vercel Hobby ($0)..."
$deployUrl = vercel deploy --prod --yes --name $VercelProject
if ($LASTEXITCODE -ne 0) {
  throw "Deploy Vercel gagal. Pastikan Anda telah login Vercel CLI (vercel login) atau sign-in pada Vercel Plugin."
}

$cleanUrl = ($deployUrl | Select-String -Pattern "https://[^\s]+" | Select-Object -Last 1).Matches.Value
if ($cleanUrl) {
  Write-Host "Deploy produksi aktif di: $cleanUrl"
  gh repo edit "Ilmialfa/$RepoName" --homepage "$cleanUrl"
}
