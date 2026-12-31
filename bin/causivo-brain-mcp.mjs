#!/usr/bin/env node
/**
 * @causivo/brain-mcp — Zero-dependency MCP stdio-to-HTTPS bridge & CLI.
 *
 * Usage:
 *   CAUSIVO_BRAIN_API_KEY=cb_live_... npx -y @causivo/brain-mcp
 *   npx -y @causivo/brain-mcp signup you@company.com
 *   npx -y @causivo/brain-mcp init --key cb_live_...
 *   npx -y @causivo/brain-mcp status
 */

import readline from "node:readline";

const BASE_URL = (process.env.CAUSIVO_BRAIN_URL || "https://www.causivo.ai/api/brain").replace(/\/+$/, "");
const MCP_URL = BASE_URL.endsWith("/mcp") ? BASE_URL : `${BASE_URL}/mcp`;
const REST_BASE = BASE_URL.endsWith("/mcp") ? BASE_URL.slice(0, -4) : BASE_URL;

function getFlag(args, flag) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  const prefix = `${flag}=`;
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : "";
}

function printHelp() {
  console.log(`@causivo/brain-mcp v1.0.0 — Cross-Agent Persistent Memory & Guardrails MCP

Commands:
  causivo-brain-mcp                     Start MCP stdio bridge (reads CAUSIVO_BRAIN_API_KEY)
  causivo-brain-mcp signup <email>      Provision a free isolated brain and print your API key once
  causivo-brain-mcp init [--key KEY]    Print ready-to-paste configs for Claude Code, Cursor & Codex
  causivo-brain-mcp status              Verify your API key and show current plan / quota usage

Environment:
  CAUSIVO_BRAIN_API_KEY   Bearer key (cb_live_...) from https://www.causivo.ai/brain/
  CAUSIVO_BRAIN_URL       Optional API base override (default: https://www.causivo.ai/api/brain)
`);
}

async function cmdSignup(email) {
  if (!email || !email.includes("@")) {
    console.error("Usage: causivo-brain-mcp signup you@company.com");
    process.exit(1);
  }
  const res = await fetch(`${REST_BASE}/v1/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    console.error(`Signup failed (${res.status}): ${data.message || data.error || "unknown error"}`);
    process.exit(1);
  }
  if (data.api_key) {
    console.log(`\nProvisioned isolated Causivo Brain (${data.tenant_id}, plan=${data.plan})`);
    console.log(`API Key (shown ONCE — store safely):\n\n  ${data.api_key}\n`);
    console.log(`Quickstart (Claude Code native HTTP MCP):`);
    console.log(`  claude mcp add --transport http causivo-brain ${MCP_URL} --header "Authorization: Bearer ${data.api_key}"\n`);
  } else {
    console.log(data.message || "Account already exists for this email.");
  }
}

async function cmdStatus(apiKey) {
  if (!apiKey) {
    console.error("Missing CAUSIVO_BRAIN_API_KEY (or pass --key cb_live_...).");
    process.exit(1);
  }
  const res = await fetch(`${REST_BASE}/v1/status`, {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
  });
  const data = await res.json();
  if (!res.ok) {
    console.error(`Status check failed (${res.status}): ${data.message || data.error || "unauthorized"}`);
    process.exit(1);
  }
  console.log(JSON.stringify(data, null, 2));
}

async function cmdInit(apiKey) {
  const displayKey = apiKey || "cb_live_YOUR_API_KEY";
  if (apiKey) {
    try {
      const res = await fetch(`${REST_BASE}/v1/status`, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      });
      if (res.ok) {
        const st = await res.json();
        console.log(`Verified key for tenant ${st.tenant_id} (plan=${st.plan})\n`);
      } else {
        console.error(`Warning: API key check returned HTTP ${res.status}\n`);
      }
    } catch (err) {
      console.error(`Warning: could not reach ${REST_BASE}: ${err.message}\n`);
    }
  }
  console.log(`=== 1. Claude Code (Native Streamable HTTP) ===
claude mcp add --transport http causivo-brain ${MCP_URL} \\
  --header "Authorization: Bearer ${displayKey}"

=== 2. Cursor / Windsurf (.cursor/mcp.json) ===
${JSON.stringify(
    {
      mcpServers: {
        "causivo-brain": {
          url: MCP_URL,
          headers: { Authorization: `Bearer ${displayKey}` },
        },
      },
    },
    null,
    2
  )}

=== 3. Codex CLI (~/.codex/config.toml) ===
[mcp_servers.causivo_brain]
url = "${MCP_URL}"
bearer_token_env_var = "CAUSIVO_BRAIN_API_KEY"

=== 4. Universal Stdio Bridge (any MCP host) ===
export CAUSIVO_BRAIN_API_KEY="${displayKey}"
npx -y @causivo/brain-mcp
`);
}

function writeOut(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

async function runStdioBridge(apiKey) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const rawLine of rl) {
    const line = rawLine.trim();
    if (!line) continue;

    let msg;
    try {
      msg = JSON.parse(line);
    } catch (err) {
      writeOut({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: `Invalid JSON: ${err.message}` },
      });
      continue;
    }

    const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== undefined;
    if (!apiKey) {
      if (hasId) {
        writeOut({
          jsonrpc: "2.0",
          id: msg.id,
          error: {
            code: -32001,
            message:
              "CAUSIVO_BRAIN_API_KEY is not set. Generate a free key at https://www.causivo.ai/brain/ or run: npx -y @causivo/brain-mcp signup you@company.com",
          },
        });
      }
      continue;
    }

    try {
      const res = await fetch(MCP_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(msg),
      });

      if (res.status === 202 || res.status === 204) {
        continue;
      }

      const text = await res.text();
      if (!text.trim()) {
        continue;
      }

      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        if (hasId) {
          writeOut({
            jsonrpc: "2.0",
            id: msg.id,
            error: { code: -32000, message: `Upstream HTTP ${res.status}: ${text.slice(0, 300)}` },
          });
        }
        continue;
      }

      if (!res.ok && !parsed.jsonrpc) {
        if (hasId) {
          writeOut({
            jsonrpc: "2.0",
            id: msg.id,
            error: {
              code: res.status === 401 ? -32001 : -32000,
              message: parsed.message || parsed.error || `HTTP ${res.status}`,
            },
          });
        }
        continue;
      }

      writeOut(parsed);
    } catch (err) {
      if (hasId) {
        writeOut({
          jsonrpc: "2.0",
          id: msg.id,
          error: { code: -32002, message: `Network error calling ${MCP_URL}: ${err.message}` },
        });
      }
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] || "";
  const keyArg = getFlag(args, "--key") || process.env.CAUSIVO_BRAIN_API_KEY || "";

  if (cmd === "-h" || cmd === "--help" || cmd === "help") {
    printHelp();
    return;
  }
  if (cmd === "signup") {
    await cmdSignup(args[1] || "");
    return;
  }
  if (cmd === "init") {
    await cmdInit(keyArg);
    return;
  }
  if (cmd === "status") {
    await cmdStatus(keyArg);
    return;
  }
  await runStdioBridge(keyArg);
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});
