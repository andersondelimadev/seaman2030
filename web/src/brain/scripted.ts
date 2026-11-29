import type { Brain, BrainInput, BrainOutput } from "./brain";
import { readAnswer } from "../domain/reader";
import { chooseReaction, type Scene } from "../domain/scene";
import type { Rng } from "../domain/rng";

export class ScriptedBrain implements Brain {
  constructor(
    private readonly scene: Scene,
    private readonly rng: Rng,
  ) {}

  async reply(input: BrainInput): Promise<BrainOutput> {
    const reading = readAnswer(input.mensagem);
    const { fala } = chooseReaction(this.scene, reading, this.rng, input.ultimaFala);
    return { fala, origem: "roteiro" };
  }
}
