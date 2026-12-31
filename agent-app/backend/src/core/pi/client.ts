import { ModelRuntime } from "@earendil-works/pi-coding-agent";
import { data } from "../../config/database.ts";
import { config } from "../../config/env.ts";
export async function client(modelId: string) {
  const runtime = await ModelRuntime.create({
    authPath: data + "auth.json",
    modelsPath: data + "models.json",
  });
  runtime.registerProvider("yunshu", {
    baseUrl: config.url,
    api: "openai-completions",
    apiKey: config.key,
    models: [
      {
        id: modelId,
        name: modelId,
        reasoning: false,
        input: ["text"],
        contextWindow: 64000,
        maxTokens: 8192,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      },
    ],
  });
  const model = runtime.getModel("yunshu", modelId);
  if (!model) throw Error("无法载入模型");
  return { model, modelRuntime: runtime };
}
