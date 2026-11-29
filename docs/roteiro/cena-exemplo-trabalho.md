# Cena de exemplo — Trabalho e oportunidade

Status: **exemplo para validar o formato (ADR-0010)**. Não é o roteiro final do Dia 1. Todas as falas são originais.

```yaml
id: exemplo-trabalho
tema: trabalho e oportunidade
maxWords: 10

abertura:
  - "No que você trabalha?"

# Primeira leitura: o que o jogador disse sobre o trabalho dele
# Fato guardado: profissao (texto curto)
gancho_fato:
  chave: profissao
  fonte: resposta_da_abertura

# Segunda pergunta
pergunta_2:
  - "Gosta disso ou só aguenta?"

leitura_2:
  concorda:   # "gosto", "amo", "sim"
    concordar:
      - peso: 3
        fala: "Raro. Anote isso."
      - peso: 2
        fala: "Suspeito. Ninguém gosta tanto assim."
    perguntar:
      - peso: 2
        fala: "O que você faria se parasse?"
    imprevisivel:
      - peso: 1
        fala: "Esqueci o que ia dizer. Continue."
  discorda:   # "não gosto", "só aguento"
    concordar:
      - peso: 3
        fala: "Pelo menos você é sincero."
    discordar:
      - peso: 2
        fala: "Reclamar é fácil. Mudar dá trabalho."
    perguntar:
      - peso: 2
        fala: "E por que não muda?"
  vago:       # qualquer coisa que o motor não leu com segurança
    desviar:
      - peso: 3
        fala: "Hm. Continue."
      - peso: 1
        fala: "Falamos disso outro dia."
  ofensivo:
    desviar:
      - peso: 1
        fala: "Fale direito comigo."

gancho_retorno:
  depois_de_dias: 3
  condicao: "leitura_2 == discorda"
  fala: "Você disse que só aguenta o trabalho. Mudou algo?"
```

## Teste esperado (para a Fatia 1)
Com a mesma semente e a mesma leitura, a fala escolhida é sempre a mesma. Com sementes diferentes, a fala varia, nunca repete a anterior, e `imprevisivel` não passa do teto por dia.
