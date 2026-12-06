# OpenCode Vibe

Use Mistral Vibe Code models in OpenCode V2. The plugin runs Mistral’s official
Vibe runtime over the Agent Client Protocol (ACP) and uses your Vibe sign-in.

## Why this exists

The upstream plugin assumes `vibe-acp` is already installed. On ARM64 Termux,
OpenCode runs, but Mistral’s standard package has no Android build. This fork
installs Mistral’s official ARM64 Linux runtime using Termux’s glibc and uses
PRoot to launch the interactive sign-in screen. The setup uses Mistral’s
standard installation on Windows, macOS, and Linux.

## Setup

You need [OpenCode 2.4.2 or newer in the V2 series](https://opencode.ai/docs),
[Node.js 20 or newer](https://nodejs.org/), and [Git](https://git-scm.com/).

| Platform | Additional requirements |
| --- | --- |
| ARM64 Termux | `curl`, glibc, and PRoot. [OpenCode for Termux](https://github.com/samperez10/opencode-termux) sets up glibc and PRoot. |
| Windows x64, macOS, Linux | [`uv`](https://docs.astral.sh/uv/getting-started/installation/) on your PATH. |

```sh
git clone https://github.com/samperez10/opencode-vibe.git
cd opencode-vibe
node scripts/setup.mjs
```

Sign in with your Mistral Vibe account and turn off pay-as-you-go in
[Mistral Admin](https://admin.mistral.ai/subscription). If you already have a
working Vibe sign-in on this machine, run `node scripts/setup.mjs --skip-auth`.

## Usage

1. Open OpenCode in your project and run `/models`.
2. Choose a model under **Vibe Agent**. The signed-in Vibe runtime supplies
   the list, so available models can vary by account.
3. To check your allowance, send a short prompt and run `/vibe-usage` in that
   session. [Mistral Admin](https://admin.mistral.ai/subscription) shows Vibe and
   API usage separately.

If your model list was cached before sign-in, start OpenCode once with
`VIBE_AGENT_REFRESH_MODELS=1` and `--standalone`.

```sh
VIBE_AGENT_REFRESH_MODELS=1 opencode --standalone
```

```powershell
$env:VIBE_AGENT_REFRESH_MODELS = "1"
opencode --standalone
Remove-Item Env:VIBE_AGENT_REFRESH_MODELS
```

See the [provider reference](docs/PROVIDER.md) for manual setup, configuration,
permissions, and troubleshooting.

## Attribution

Forked from [PVLPM/opencode-vibe-agent](https://github.com/PVLPM/opencode-vibe-agent).
Released under the [MIT License](LICENSE). See [NOTICE](NOTICE) for upstream attribution.
