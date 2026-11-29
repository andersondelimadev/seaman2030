// ADR-0006: 429, erro ou timeout da LLM caem em fala roteirizada. O jogo não quebra.
import type { Brain, BrainInput, BrainOutput } from "./brain";

export class FallbackBrain implements Brain {
  constructor(
    private readonly primary: Brain,
    private readonly fallback: Brain,
    private readonly timeoutMs = 15_000,
  ) {}

  async reply(input: BrainInput): Promise<BrainOutput> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), this.timeoutMs);
      });
      return await Promise.race([this.primary.reply(input), timeout]);
    } catch {
      return this.fallback.reply(input);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
