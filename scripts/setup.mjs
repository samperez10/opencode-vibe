#!/usr/bin/env node
import { spawnSync } from "node:child_process"
import { lstatSync, mkdirSync, realpathSync, symlinkSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, isAbsolute, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

const version = "3.2.1"
const defaultPlugin = "github:samperez10/opencode-vibe#main"
const scriptDir = dirname(fileURLToPath(import.meta.url))
const windows = process.platform === "win32"
const termux = process.platform === "android" ||
  (process.platform === "linux" && Boolean(process.env.TERMUX_VERSION))
const childEnv = { ...process.env }
delete childEnv.MISTRAL_API_KEY

function command(file, args, { capture = false, shell = false, timeout } = {}) {
  const result = spawnSync(file, args, {
    env: childEnv,
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
    shell,
    timeout,
    windowsHide: true,
  })
  if (result.error) throw new Error(`${file}: ${result.error.message}`)
  if (result.status !== 0) {
    const detail = capture && result.stderr?.trim()
    throw new Error(`${file} exited with ${result.status ?? result.signal}${detail ? `: ${detail}` : ""}`)
  }
  return capture ? result.stdout.trim() : ""
}

function hasEntry(path) {
  try {
    lstatSync(path)
    return true
  } catch (error) {
    if (error.code === "ENOENT") return false
    throw error
  }
}

function compatible(path) {
  try {
    const banner = command(path, ["--version"], { capture: true, timeout: 15_000 })
    const match = /\bvibe-acp\s+(\d+)\.(\d+)\.(\d+)\b/.exec(banner)
    return Boolean(match && (+match[1] > 3 || (+match[1] === 3 && +match[2] >= 2)))
  } catch {
    return false
  }
}

function requireRuntime(path) {
  if (!compatible(path)) throw new Error(`Expected vibe-acp 3.2.0 or later at ${path}`)
  return path
}

function termuxRuntime() {
  if (process.arch !== "arm64") throw new Error("The Termux installer supports ARM64")
  const home = homedir()
  const data = process.env.XDG_DATA_HOME || join(home, ".local", "share")
  const bin = process.env.UV_TOOL_BIN_DIR || process.env.XDG_BIN_HOME ||
    (process.env.XDG_DATA_HOME ? resolve(data, "..", "bin") : join(home, ".local", "bin"))
  if (!isAbsolute(bin) || !isAbsolute(data)) throw new Error("Use absolute XDG and uv paths")
  const exposed = join(bin, "vibe-acp")
  if (hasEntry(exposed)) return requireRuntime(realpathSync(exposed))

  const managed = join(data, "opencode-vibe-termux", version)
  const checkout = join(scriptDir, "..", ".termux-runtime", version, "vibe-acp")
  const checkoutInstalled = compatible(checkout)
  if (!checkoutInstalled && !hasEntry(managed)) {
    command("sh", [join(scriptDir, "install-termux-runtime.sh"), managed])
  }
  const runtime = requireRuntime(checkoutInstalled ? checkout : join(managed, "vibe-acp"))
  mkdirSync(bin, { recursive: true })
  try {
    symlinkSync(runtime, exposed)
  } catch (error) {
    if (error.code !== "EEXIST" || realpathSync(exposed) !== realpathSync(runtime)) throw error
  }
  return runtime
}

function desktopRuntime() {
  const bin = command("uv", ["tool", "dir", "--bin"], { capture: true, timeout: 15_000 })
  if (!isAbsolute(bin)) throw new Error("uv did not report an absolute tool directory")
  const binary = join(bin, windows ? "vibe-acp.exe" : "vibe-acp")
  if (!compatible(binary)) {
    command("uv", ["tool", "install", "--python", "3.14", `mistral-vibe==${version}`])
  }
  return requireRuntime(binary)
}

try {
  const { values } = parseArgs({ options: {
    plugin: { type: "string", default: defaultPlugin },
    "skip-auth": { type: "boolean" },
    help: { type: "boolean", short: "h" },
  } })
  if (values.help) {
    console.log("Usage: node scripts/setup.mjs [--plugin <npm-or-github-spec>] [--skip-auth]")
    process.exit(0)
  }

  // The Windows npm launcher can be a .cmd file. Accept only package-spec characters
  // that are safe to send through cmd.exe.
  if (!/^[a-z0-9@][a-z0-9@._:/#-]*$/i.test(values.plugin)) {
    throw new Error("Expected an npm package or github:OWNER/REPO#TAG")
  }
  if (!termux && !["win32", "darwin", "linux"].includes(process.platform)) {
    throw new Error(`Unsupported platform: ${process.platform}`)
  }

  const opencode = command("opencode", ["--version"], { capture: true, shell: windows, timeout: 15_000 })
  const match = /\bv?2\.(\d+)\.(\d+)\b/.exec(opencode)
  if (!match || +match[1] < 4 || (+match[1] === 4 && +match[2] < 2)) {
    throw new Error("OpenCode V2.4.2 or newer in the V2 series is required")
  }

  const runtime = termux ? termuxRuntime() : desktopRuntime()
  if (!values["skip-auth"]) command(runtime, ["--setup"])
  command("opencode", ["plugin", "add", values.plugin], { shell: windows })
  console.log("Setup complete. Open a fresh OpenCode session and select a Vibe Agent model.")
  console.log("Keep pay-as-you-go off for the subscription account used by this plugin.")
} catch (error) {
  console.error(`Setup failed: ${error.message}`)
  process.exitCode = 1
}
