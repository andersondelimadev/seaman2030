# Estudo estrutural do jogo original

Este diretório guarda anotações **estruturais** feitas pelo dono do produto ao rejogar o original.

## Regra anti-cópia (obrigatória)
- **Este repositório é público** e "Seaman" é marca registrada.
- **Nunca** copie falas, nomes, frases nem traduções literais do jogo original.
- Registre apenas a **estrutura** da conversa, com as **suas próprias palavras**.

## Modelo de ficha (`dia-01.md` ... `dia-30.md`)
Uma linha por troca:

```markdown
| Tema | Tipo de pergunta | Reação do bicho | Tática de sarcasmo | Memória usada |
|---|---|---|---|---|
```

### Valores permitidos
- **Tipo de pergunta:** `aberta`, `sim-nao`, `escolha`, `numerica`, `data`
- **Tática de sarcasmo:** `fingir-surpresa`, `desdem`, `elogio-falso`, `pergunta-retorica`, `cobrar-memoria`, `mudar-de-assunto`, `exagero`, `falsa-humildade`, `ameaca-vazia`, `dispensa`
- **Tema**, **Reação do bicho** e **Memória usada:** texto livre curto (máximo **100 caracteres** por célula), **sem** aspas (`"`, `«`, `»`) e **sem** travessão (`—`). Máximo **40 linhas** por dia.

## Como validar e resumir (a partir de `web/`)
- Validar todos os dias: `npx tsx ../scripts/estudo-original.ts validar`
- Gerar `RESUMO.md`: `npx tsx ../scripts/estudo-original.ts resumir`
