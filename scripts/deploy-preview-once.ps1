$ErrorActionPreference = 'Stop'
$checkout = (Get-Location).Path
$previewCommit = 'c4b3b226f5f82996454fd046b82f15a3f754a207'
$tagCommit = 'd83fb2f625d972cc1b334a0bdd2461824fc13cd0'
$account = '2d8a5db163f1be4f0be19b7fd6261402'
$repoOwner = 'first254899'
$repoName = 'cloudflare-web-starter'
$project = 'cloudflare-web-starter-preview'
$workerName = 'cloudflare-web-starter-api-preview'
$pagesHost = "$project.pages.dev"
$frontend = "https://preview.$pagesHost"
$worker = "https://$workerName.firstnaampawa.workers.dev"
$accountApi = "https://api.cloudflare.com/client/v4/accounts/$account"

function Log-Result($message) {
    Write-Host ([string]$message)
}

function Invoke-Cf($method, $path, $body) {
    $arguments = @{
        Method = $method
        Uri = "$accountApi/$path"
        Headers = @{ Authorization = "Bearer $env:CLOUDFLARE_API_TOKEN" }
        TimeoutSec = 45
    }
    if ($null -ne $body) {
        $arguments.ContentType = 'application/json'
        $arguments.Body = ConvertTo-Json -InputObject $body -Depth 20 -Compress
    }

    try {
        $response = Invoke-RestMethod @arguments
    } catch {
        $detail = $_.ErrorDetails.Message
        if ($detail) {
            try {
                $messages = ($detail | ConvertFrom-Json).errors | ForEach-Object { "$($_.code) $($_.message)" }
                if ($messages) { $detail = $messages -join ', ' }
            } catch {}
        }
        if (-not $detail) { $detail = $_.Exception.Message }
        throw "Cloudflare $method $path failed. $detail"
    }
    if ($response.success -ne $true) { throw "Cloudflare $method $path did not report success." }
    $response
}

function Assert-PagesProject($config) {
    if ($config.name -ne $project -or $config.subdomain -ne $pagesHost -or $config.production_branch -ne 'main') {
        throw 'Unexpected Pages project name, hostname, or production branch.'
    }
    if ($config.source.type -ne 'github' -or $config.source.config.owner -ne $repoOwner -or $config.source.config.repo_name -ne $repoName) {
        throw 'Cloudflare did not confirm the approved GitHub repository on the Pages project.'
    }
    if ($config.source.config.production_deployments_enabled -ne $false -or $config.source.config.preview_deployment_setting -ne 'none') {
        throw 'Cloudflare did not confirm that automatic production and preview deployments are disabled.'
    }
    if ($config.deployment_configs.preview.env_vars.VITE_API_ORIGIN.value -ne $worker) {
        throw 'The Pages project did not confirm the preview Worker origin.'
    }
}

function Get-LiveUrl($uri, $headers) {
    for ($attempt = 1; $attempt -le 20; $attempt++) {
        try { return Invoke-WebRequest -UseBasicParsing -Uri $uri -Headers $headers -TimeoutSec 12 }
        catch { if ($attempt -eq 20) { throw }; Start-Sleep -Seconds 4 }
    }
}

function Invoke-Preview {
    Set-Location -LiteralPath $checkout
    Log-Result 'PREVIEW STARTED'
    if ((git rev-parse HEAD) -ne $previewCommit -or (git rev-parse 'HEAD^') -ne $tagCommit -or (git status --porcelain)) {
        throw 'The prepared v1.0.0 preview checkout is not clean or no longer matches the verified commit.'
    }
    $originCommit = git ls-remote origin refs/heads/preview
    git merge-base --is-ancestor $previewCommit ($originCommit -split '\s+')[0]
    if ($LASTEXITCODE -ne 0) { throw 'The GitHub preview branch is not based on verified CI.' }
    $env:CLOUDFLARE_ACCOUNT_ID = $account
    $env:WRANGLER_SEND_METRICS = 'false'
    $env:VITE_API_ORIGIN = $worker
    $env:CF_PAGES = '1'
    & bun scripts/check-release-config.ts preview | ForEach-Object { Log-Result $_ }
    if ($LASTEXITCODE -ne 0) { throw 'The preview release guard rejected the configuration.' }
    $repo = Invoke-RestMethod -Uri "https://api.github.com/repos/$repoOwner/$repoName" -Headers @{ 'User-Agent' = 'cloudflare-starter-preview' } -TimeoutSec 30
    if ($repo.full_name -ine "$repoOwner/$repoName" -or $repo.private) { throw 'GitHub repository identity did not match.' }
    $initialPages = (Invoke-Cf Get 'pages/projects' $null).result
    $initialWorkers = (Invoke-Cf Get 'workers/scripts' $null).result
    if (@($initialPages | Where-Object { $_.name -eq $project }).Count -or @($initialWorkers | Where-Object { $_.id -eq $workerName }).Count) {
        throw 'An approved resource already exists. Inspect it before retrying; no new actions were attempted.'
    }

    $body = @{
        name = $project
        production_branch = 'main'
        source = @{
            type = 'github'
            config = @{
                owner = $repoOwner
                owner_id = [string]$repo.owner.id
                repo_name = $repoName
                repo_id = [string]$repo.id
                production_branch = 'main'
                deployments_enabled = $false
                production_deployments_enabled = $false
                preview_deployment_setting = 'none'
                pr_comments_enabled = $false
            }
        }
        build_config = @{
            root_dir = '/'
            build_command = 'bun install --frozen-lockfile && bun run --filter @starter/web build'
            destination_dir = 'apps/web/dist'
        }
        deployment_configs = @{
            preview = @{
                env_vars = @{
                    VITE_API_ORIGIN = @{ type = 'plain_text'; value = $worker }
                    SKIP_DEPENDENCY_INSTALL = @{ type = 'plain_text'; value = 'true' }
                    BUN_VERSION = @{ type = 'plain_text'; value = '1.4.5' }
                    NODE_VERSION = @{ type = 'plain_text'; value = '24.22.1' }
                }
            }
        }
    }
    Log-Result 'Creating the Pages project with both automatic deployment controls disabled.'
    $null = Invoke-Cf Post 'pages/projects' $body
    Assert-PagesProject ((Invoke-Cf Get "pages/projects/$project" $null).result)
    $existing = (Invoke-Cf Get "pages/projects/$project/deployments" $null).result
    if (@($existing | Where-Object { $null -ne $_ }).Count -ne 0) {
        throw 'The new Pages project already has deployment records; stopped before deploying either app.'
    }
    Log-Result 'Pages project created with GitHub integration, automatic deployments disabled, and zero deployment records.'

    Push-Location apps/api
    try {
        & bun x --no-install wrangler deploy --env preview --no-x-provision --autoconfig=false --message "v1.0.0 preview $previewCommit" | ForEach-Object { Log-Result $_ }
        if ($LASTEXITCODE -ne 0) { throw 'Wrangler did not confirm the Worker deployment.' }
    } finally { Pop-Location }
    $health = Get-LiveUrl "$worker/api/v1/health" @{ Origin = $frontend }
    if ($health.StatusCode -ne 200 -or $health.Headers['Access-Control-Allow-Origin'] -ne $frontend) {
        throw 'The Worker did not pass the health and allowed-origin checks.'
    }
    $disallowed = Get-LiveUrl "$worker/api/v1/health" @{ Origin = 'https://example.org' }
    if ($disallowed.Headers['Access-Control-Allow-Origin']) { throw 'The Worker allowed an unrelated origin.' }
    Log-Result "Worker deployed and verified CORS at $worker/api/v1/health."

    & bun run --filter '@starter/web' build | ForEach-Object { Log-Result $_ }
    if ($LASTEXITCODE -ne 0) { throw 'The Pages artifact build failed.' }
    if (-not (Select-String -LiteralPath 'apps/web/dist/_headers' -SimpleMatch "connect-src 'self' $worker")) {
        throw 'The preview Pages artifact does not contain the expected Content Security Policy.'
    }

    Assert-PagesProject ((Invoke-Cf Get "pages/projects/$project" $null).result)
    Push-Location apps/api
    try {
        & bun x --no-install wrangler pages deploy '../web/dist' --project-name $project --branch preview --commit-hash $previewCommit --commit-message 'v1.0.0 preview release' | ForEach-Object { Log-Result $_ }
        if ($LASTEXITCODE -ne 0) { throw 'Wrangler did not confirm the preview Pages deployment.' }
    } finally { Pop-Location }

    $deployment = (Invoke-Cf Get "pages/projects/$project/deployments" $null).result
    $rows = @($deployment | Where-Object { $null -ne $_ })
    if ($rows.Count -ne 1 -or $rows[0].environment -ne 'preview' -or $rows[0].deployment_trigger.metadata.branch -ne 'preview' -or $rows[0].deployment_trigger.metadata.commit_hash -ne $previewCommit) {
        throw 'Cloudflare did not report exactly one Pages preview deployment at the approved commit.'
    }
    $html = Get-LiveUrl $frontend @{}
    if ($html.StatusCode -ne 200 -or -not ([string]$html.Headers['Content-Security-Policy']).Contains("connect-src 'self' $worker")) {
        throw 'The live Pages deployment did not return the expected Content Security Policy.'
    }
    Log-Result "Pages preview deployed and verified at $frontend."
    Log-Result 'PASS. Exactly one Pages preview deployment and zero production Pages deployments.'
}


if (-not $env:CLOUDFLARE_API_TOKEN) { throw 'Set the temporary token in the preview environment.' }
try {
    Invoke-Preview
} catch {
    $message = $_.Exception.Message.Replace($env:CLOUDFLARE_API_TOKEN, '[redacted]')
    Log-Result "STOPPED. $message"
    exit 1
}
