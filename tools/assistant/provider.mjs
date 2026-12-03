// AI1 phase 2: the ONE provider adapter (Anthropic Messages API). Replaceable: the handler only needs
//   complete({system, messages, tools, maxTokens}) -> {content, stopReason, usage:{inputTokens, outputTokens}, requestId}
// Provider error bodies are never passed on (they can echo input); only a short code is.
export class ProviderError extends Error { constructor(code, uncertain) { super(code); this.code = code; this.uncertain = uncertain; } }

export function createAnthropic({ apiKey, model, timeoutMs, fetchImpl = fetch }) {
  return {
    model,
    async complete({ system, messages, tools, maxTokens }) {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeoutMs);
      let res;
      try {
        res = await fetchImpl('https://api.anthropic.com/v1/messages', {
          method: 'POST', signal: ctl.signal,
          headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({ model, max_tokens: maxTokens, system, messages, tools, tool_choice: { type: 'auto' } }),
        });
      } catch { throw new ProviderError('provider_timeout_or_network', true); }   // billing unknown: the reservation stays charged
      finally { clearTimeout(timer); }
      const requestId = res.headers.get('request-id') ?? undefined;
      if (!res.ok) throw new ProviderError(`provider_http_${res.status}`, res.status >= 500);
      let j; try { j = await res.json(); } catch { throw new ProviderError('provider_bad_response', true); }
      if (!Array.isArray(j.content) || !j.usage) throw new ProviderError('provider_bad_response', true);
      return { content: j.content, stopReason: String(j.stop_reason ?? ''), usage: { inputTokens: j.usage.input_tokens | 0, outputTokens: j.usage.output_tokens | 0 }, requestId };
    },
  };
}
