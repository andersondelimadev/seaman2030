// ADR-0006: 429, erro, timeout ou fala inválida da LLM caem em fala roteirizada.
// Revisão (item 2): no timeout a chamada à LLM é CANCELADA (AbortSignal), para não gastar custo escondido.
// Revisão (item 6): a fala da LLM passa pelo Guard; e o motivo da reserva é avisado, SEM texto do jogador.
import type { Brain, BrainInput, BrainOptions, BrainOutput } from "./brain";
import { validarFala } from "../domain/guard";

export type MotivoReserva = "timeout" | "limite" | "erro" | "guard";
export type FallbackOptions = { timeoutMs?: number; onFallback?: (motivo: MotivoReserva) => void };

function motivoDoErro(err: unknown): MotivoReserva {
  const status = (err as { status?: number } | null)?.status;
  return status === 429 ? "limite" : "erro";
}

export class FallbackBrain implements Brain {
  private readonly timeoutMs: number;
  private readonly onFallback?: (motivo: MotivoReserva) => void;

  constructor(
    private readonly primary: Brain,
    private readonly fallback: Brain,
    opts: FallbackOptions = {},
  ) {
    this.timeoutMs = opts.timeoutMs ?? 15_000;
    this.onFallback = opts.onFallback;
  }

  async reply(input: BrainInput, _opts?: BrainOptions): Promise<BrainOutput> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let timedOut = false;
    let motivo: MotivoReserva | undefined;
    let resposta: BrainOutput | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          controller.abort();
          reject(new Error("timeout"));
        }, this.timeoutMs);
      });
      const out = await Promise.race([this.primary.reply(input, { signal: controller.signal }), timeout]);
      const guard = validarFala(out.fala);
      if (guard.ok) resposta = { ...out, fala: guard.fala };
      else motivo = "guard";
    } catch (err) {
      motivo = timedOut ? "timeout" : motivoDoErro(err);
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (resposta) return resposta;
    this.onFallback?.(motivo ?? "erro");
    return this.fallback.reply(input);
  }
}
