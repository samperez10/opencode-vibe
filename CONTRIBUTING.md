# Contributing

The plugin runs the official Mistral Vibe runtime over ACP. OpenCode provides
the session UI and handles the permission requests Vibe forwards.

## Local development

Install the checkout's dependencies and check the source:

```sh
npm install
npm run typecheck
node --check scripts/setup.mjs
```

Add the checkout as a local plugin in your OpenCode configuration. See the
[provider reference](docs/PROVIDER.md#from-source) for an example.

For runtime changes, check that OpenCode discovers the expected Vibe models
and that a Vibe Agent session still reports usage correctly. Sign-in and
billing checks belong to the official Vibe runtime and Mistral account.

## Source layout

- `src/plugin.ts` is the OpenCode entry point.
- `src/acp/` and `src/runtime/` manage the Vibe sessions and child process.
- `src/model/` adapts prompts, streamed output, and usage.
- `scripts/setup.mjs` runs the one-time setup.
- `scripts/install-termux-runtime.sh` installs the official Termux-compatible runtime.

Keep the [architecture contract](docs/ARCHITECTURE.md) in sync with changes
to process handling, billing checks, and permission relay.

The project is [MIT licensed](LICENSE). Preserve the upstream attribution
in [NOTICE](NOTICE).
