# OpenCode Vibe

Vibe Agent is an OpenCode V2 provider that drives Mistral’s official
`vibe-acp` runtime. See [CONTRIBUTING.md](CONTRIBUTING.md) for the layout and
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing provider behavior.

- Keep installation in `scripts/setup.mjs` and the Termux runtime installer.
- Keep the credential, billing, and process containment checks in the provider.
- Describe permission behavior accurately. OpenCode receives the approval
  requests Vibe sends over ACP.
- Run the source and installer checks in [CONTRIBUTING.md](CONTRIBUTING.md).
- Preserve the upstream MIT license and attribution.
