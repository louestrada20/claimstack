# Self-Hosted GitHub Actions Runner Setup

This guide explains how to set up a self-hosted GitHub Actions runner on your Windows machine to enable Claude Code auto-fixes using your Max subscription.

## Why Self-Hosted?

- **No API Key Required**: Uses your existing Claude Max subscription
- **Full Claude Code Access**: Same capabilities as running locally
- **Cost Effective**: No per-request API charges
- **Your Machine**: Runs on your Windows PC when you're working

## Prerequisites

1. **Claude Code CLI** installed and authenticated with Max subscription
2. **Node.js 20+** installed
3. **Git** installed
4. **GitHub CLI (gh)** installed and authenticated

## Setup Instructions

### Step 1: Create a Runner on GitHub

1. Go to your repository: https://github.com/louestrada20/the-road-to-next-app
2. Click **Settings** > **Actions** > **Runners**
3. Click **New self-hosted runner**
4. Select **Windows** and **x64**

### Step 2: Download and Configure the Runner

Open PowerShell as Administrator and run:

```powershell
# Create a folder for the runner
mkdir C:\actions-runner
cd C:\actions-runner

# Download the runner (check GitHub for latest version)
Invoke-WebRequest -Uri https://github.com/actions/runner/releases/download/v2.321.0/actions-runner-win-x64-2.321.0.zip -OutFile actions-runner.zip

# Extract
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::ExtractToDirectory("$PWD\actions-runner.zip", "$PWD")
```

### Step 3: Configure the Runner

```powershell
# Configure (use the token from GitHub Settings > Actions > Runners)
.\config.cmd --url https://github.com/louestrada20/the-road-to-next-app --token YOUR_TOKEN_HERE

# When prompted:
# - Runner group: press Enter for default
# - Runner name: press Enter for default (or enter a custom name)
# - Labels: press Enter for default
# - Work folder: press Enter for default
```

### Step 4: Install as a Windows Service (Recommended)

This keeps the runner running in the background:

```powershell
# Install the service (run as Administrator)
.\svc.cmd install

# Start the service
.\svc.cmd start

# Check status
.\svc.cmd status
```

### Step 5: Verify Claude Code is Accessible

The runner needs access to Claude Code. Ensure:

1. Claude Code is installed globally: `npm install -g @anthropic-ai/claude-code`
2. You're logged in: `claude --version` should work
3. Your Max subscription is active

### Step 6: Test the Setup

1. Create a test issue with the `build-failure` label
2. Or comment `@claude test` on any issue
3. Watch the Actions tab to see the workflow run

## How It Works

```
Build Fails on GitHub
        ↓
Issue Created (with build-failure label)
        ↓
claude-fix.yml Workflow Triggers
        ↓
Runs on YOUR Windows PC (self-hosted)
        ↓
Claude Code analyzes & fixes (using your Max sub)
        ↓
Runs npm run check to verify
        ↓
Creates PR if fix works
        ↓
You review & merge on GitHub
```

## Troubleshooting

### Runner Not Starting
```powershell
# Check service status
.\svc.cmd status

# View logs
Get-Content .\_diag\*.log -Tail 50
```

### Claude Code Not Found
```powershell
# Ensure it's in PATH
$env:PATH += ";$env:USERPROFILE\.claude\bin"

# Or install globally
npm install -g @anthropic-ai/claude-code
```

### Permission Issues
- Run PowerShell as Administrator for service installation
- Ensure the service account has access to Node.js and Claude Code

## Managing the Runner

```powershell
# Stop the service
.\svc.cmd stop

# Uninstall the service
.\svc.cmd uninstall

# Run interactively (for debugging)
.\run.cmd
```

## Security Notes

- The runner only activates for `build-failure` issues or `@claude` mentions
- It can only create PRs, not merge them
- All changes require your manual review before merging
- The runner uses your GitHub token with limited permissions

## Cost

- **Runner**: Free (runs on your machine)
- **Claude Code**: Included in your Max subscription
- **GitHub Actions**: Self-hosted minutes are free
