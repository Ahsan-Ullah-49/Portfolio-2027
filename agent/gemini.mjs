// The line to Google's Gemini. One function: it sends the talk so far and gives back the next steps of the model.
const URL_ = "https://generativelanguage.googleapis.com/v1beta/interactions";
/** Tried from left to right. Every model has its own free allowance, so the next one helps when the first is used up. */
export const MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];

const failed = (status, code) =>
  Object.assign(new Error("model"), { name: "ModelError", status, code: String(code ?? "").slice(0, 40) });

/**
 * `ask({ system, tools, input, model }, signal)` returns `{ steps, model }`.
 * Nothing is stored at Google by this call (`store: false`), so the whole talk goes along every time.
 */
export function makeGemini({ key, models = MODELS }, web = fetch) {
  const one = async (model, { system, tools, input }, signal) => {
    const res = await web(URL_, {
      method: "POST",
      signal,
      redirect: "error",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        model,
        system_instruction: system,
        input,
        tools,
        generation_config: { max_output_tokens: 2000, thinking_level: "low" },
        store: false,
      }),
    });
    const data = await res.json().catch(() => null);
    const code = data?.error?.code;
    if (res.status === 400 && ["safety", "jailbreak", "prohibited_content", "blocklist"].includes(code))
      return { steps: [], blocked: true, model };
    if (!res.ok) throw failed(res.status, code);
    if (!Array.isArray(data?.steps) || data.status === "failed") throw failed(res.status, data?.status);
    return { steps: data.steps, model };
  };
  return async (question, signal) => {
    // In the middle of an answer the model stays the same: only it can read its own thoughts.
    const list = question.model ? [question.model] : models;
    for (const [i, model] of list.entries()) {
      try {
        return await one(model, question, signal);
      } catch (e) {
        const next = [404, 429, 500, 503].includes(e?.status) && i < list.length - 1;
        if (!next || signal?.aborted) throw e;
      }
    }
  };
}
