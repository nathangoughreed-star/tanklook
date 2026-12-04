// AI1: alternative provider adapter: the owner's own Claude Code CLI (`claude -p`), so a turn is paid from the owner's PLAN usage, not the API.
// Same contract as provider.mjs. Differences, all deliberate:
//  - ANTHROPIC_API_KEY / ANTHROPIC_AUTH_TOKEN are REMOVED from the child's environment, so the CLI can only use the plan login (never silently bills the API).
//  - No tools, no slash commands, no session saved, run in an empty temp folder (so no project files or memory are loaded).
//  - The model cannot use native tool calls here; it answers with one JSON object which is turned back into the same blocks. The executor
//    validates everything either way.
//  - cost is the CLI's own notional API-equivalent figure: used for the cap's accounting, not a bill.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ProviderError } from './provider.mjs';

const FORMAT = `
OUTPUT FORMAT (strict): reply with ONE JSON object and nothing else, no markdown fence:
{"text": "<one or two plain sentences for the person, or empty>", "calls": [{"name": "search_catalog" | "apply_actions", "input": {...}}]}
"calls" holds the tool calls you would make (search_catalog calls, or one apply_actions as your final step); use [] when you only reply in text.
The tools and their input schemas are:
`;

const line = b => b.type === 'text' ? `ASSISTANT: ${b.text}` : b.type === 'tool_use' ? `ASSISTANT CALLED ${b.name} ${JSON.stringify(b.input)}` : `TOOL RESULT: ${typeof b.content === 'string' ? b.content : JSON.stringify(b.content)}`;
export const transcript = messages => messages.map(m => typeof m.content === 'string' ? `${m.role === 'user' ? 'USER' : 'ASSISTANT'}: ${m.content}` : m.content.map(line).join('\n')).join('\n\n');

/** The first balanced {...} in `s`, parsed; null if none. */
export function firstJson(s) {
  const a = s.indexOf('{'); if (a < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = a; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}' && --depth === 0) { try { return JSON.parse(s.slice(a, i + 1)); } catch { return null; } }
  }
  return null;
}

export function createClaudeCli({ model = 'haiku', timeoutMs = 90000, bin = process.env.ASSISTANT_CLAUDE_BIN || 'claude', spawnImpl = spawn }) {
  return {
    model: `claude-code:${model}`,
    async complete({ system, messages, tools }) {
      const sys = `${system}\n${FORMAT}${JSON.stringify(tools.map(t => ({ name: t.name, description: t.description, input_schema: t.input_schema })))}`;
      const env = { ...process.env }; delete env.ANTHROPIC_API_KEY; delete env.ANTHROPIC_AUTH_TOKEN; env.MAX_THINKING_TOKENS = '0'; env.CLAUDE_CODE_DISABLE_CLAUDE_MDS = '1'; env.CLAUDE_CODE_DISABLE_AUTO_MEMORY = '1';   // R299: no user CLAUDE.md or memory in the prompt (measured: 2813 -> 143 input tokens)
      const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'ai1-cli-'));
      const args = ['-p', '--output-format', 'json', '--model', model, '--effort', 'low', '--system-prompt', sys, '--tools', '', '--disable-slash-commands', '--no-session-persistence', '--strict-mcp-config', '--setting-sources', 'project'];   // user settings (hooks, plugins, permissions) are not loaded; the cwd is an empty temp folder so 'project' loads nothing. --bare would also skip them but disables the plan login
      const raw = await new Promise((resolve, reject) => {
        const p = spawnImpl(bin, args, { cwd, env, windowsHide: true });
        let out = ''; const timer = setTimeout(() => { p.kill(); reject(new ProviderError('provider_timeout_or_network', true)); }, timeoutMs);
        p.stdout.on('data', d => { out += d; if (out.length > 200000) p.kill(); });
        p.on('error', () => { clearTimeout(timer); reject(new ProviderError('cli_not_found', false)); });
        p.on('close', code => { clearTimeout(timer); code === 0 ? resolve(out) : reject(new ProviderError(`cli_exit_${code}`, true)); });
        p.stdin.end(transcript(messages));
      }).finally(() => { try { fs.rmSync(cwd, { recursive: true, force: true }); } catch { /* temp */ } });
      let j; try { j = JSON.parse(raw); } catch { throw new ProviderError('provider_bad_response', true); }
      if (j.is_error || typeof j.result !== 'string') throw new ProviderError('provider_bad_response', true);
      const o = firstJson(j.result) ?? { text: j.result.slice(0, 600), calls: [] };
      const content = [];
      if (typeof o.text === 'string' && o.text.trim()) content.push({ type: 'text', text: o.text });
      (Array.isArray(o.calls) ? o.calls : []).slice(0, 4).forEach((c, i) => { if (c && tools.some(t => t.name === c.name)) content.push({ type: 'tool_use', id: `toolu_cli_${Date.now().toString(36)}${i}`, name: c.name, input: c.input ?? {} }); });
      const u = j.usage ?? {};
      return { content, stopReason: content.some(b => b.type === 'tool_use') ? 'tool_use' : 'end_turn',
        usage: { inputTokens: (u.input_tokens | 0) + (u.cache_creation_input_tokens | 0) + (u.cache_read_input_tokens | 0), outputTokens: u.output_tokens | 0, costUsd: Number.isFinite(j.total_cost_usd) ? j.total_cost_usd : null }, requestId: j.session_id };
    },
  };
}
