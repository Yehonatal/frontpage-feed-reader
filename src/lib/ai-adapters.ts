export interface AIConfig {
  provider: "openai" | "anthropic" | "gemini" | "custom";
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface AIServiceAdapter {
  execute(config: AIConfig, systemPrompt: string, userPrompt: string): Promise<string>;
}

class OpenAIAdapter implements AIServiceAdapter {
  async execute(config: AIConfig, systemPrompt: string, userPrompt: string): Promise<string> {
    const url = `${config.baseUrl || "https://api.openai.com/v1"}/chat/completions`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model || "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenAI API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || "";
  }
}

class AnthropicAdapter implements AIServiceAdapter {
  async execute(config: AIConfig, systemPrompt: string, userPrompt: string): Promise<string> {
    const url = "https://api.anthropic.com/v1/messages";
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": config.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: config.model || "claude-3-5-haiku-20241022",
        max_tokens: 1024,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Anthropic API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    return data.content?.[0]?.text || "";
  }
}

class GeminiAdapter implements AIServiceAdapter {
  async execute(config: AIConfig, systemPrompt: string, userPrompt: string): Promise<string> {
    const model = config.model || "gemini-1.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.apiKey}`;
    
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `${systemPrompt}\n\nUser request/content:\n${userPrompt}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.3,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  }
}

class CustomAdapter implements AIServiceAdapter {
  async execute(config: AIConfig, systemPrompt: string, userPrompt: string): Promise<string> {
    if (!config.baseUrl) {
      throw new Error("Base URL is required for custom AI provider");
    }
    const url = `${config.baseUrl}/chat/completions`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Custom API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || "";
  }
}

export function getAIAdapter(provider: string): AIServiceAdapter {
  switch (provider) {
    case "openai":
      return new OpenAIAdapter();
    case "anthropic":
      return new AnthropicAdapter();
    case "gemini":
      return new GeminiAdapter();
    case "custom":
      return new CustomAdapter();
    default:
      throw new Error(`Unsupported AI provider: ${provider}`);
  }
}
