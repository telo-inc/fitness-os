# Fitness OS: o seu corpo, com os seus números

**In English:** training, sleep, heart, food and your next race around a body made of light, built with your
own Apple Health data. The page opens in English in an English browser. To set it up, paste this into Claude
Code, Codex or Cursor, on your computer:

```
Set up my fitness OS. Download https://github.com/telo-inc/fitness-os, read its AGENTS.md and follow it.
Show me the page with example numbers first, then help me connect telo so it uses my own data.
```

More at [telo.health/fitness-os](https://telo.health/fitness-os). Everything below is in Portuguese.

---

Treino, sono, coração, comida e a próxima prova em volta de um corpo feito de luz. Ele corre com os
seus treinos, dorme com o seu sono e enche com o que você comeu.

![A tela Hoje do Fitness OS](assets/fitness-os.webp)

O código é seu: baixe, abra na sua IA e peça pra mudar o que quiser.

## O jeito mais fácil

Copie isto e cole no Claude Code, no Codex ou no Cursor, no computador:

```
Monta o meu fitness OS.

1. Baixe https://github.com/telo-inc/fitness-os numa pasta chamada fitness-os (git clone, ou o zip https://github.com/telo-inc/fitness-os/archive/refs/heads/main.zip). Leia o AGENTS.md de lá e siga o que ele diz.
2. Abra a página pra eu ver, ainda com números de exemplo.
3. Me ajude a conectar o telo, pra ela usar os meus treinos, o meu sono e o meu coração. Se eu ainda não tiver o app, me mande o link.
4. No fim, pergunte o que eu quero mudar no visual. A página é minha.

Eu posso não ser técnico: explique em frases curtas e faça por mim tudo o que der.
```

## Só ver, sem IA

Baixe a pasta (**Code → Download ZIP**), abra o zip e dê dois cliques em `index.html`, no computador.
Ela abre com números de exemplo. As setas do teclado trocam de tela, e o mouse gira o corpo.

## As oito telas

| Tela | O que mostra |
| --- | --- |
| Hoje | prontidão, sono, coração, treino da semana e metas |
| Treino | tempo por esporte, condicionamento e cansaço, últimos treinos |
| Análise | a última corrida, quilômetro a quilômetro, com as zonas do coração |
| Coração | repouso, variabilidade, hora a hora, VO2 máx e a idade do seu fôlego |
| Sono | fases, 14 noites, respiração, oxigênio e temperatura |
| Comida | calorias, macros, refeições, água e peso |
| Prova | contagem, fases, alvo e calendário |
| Ano | cada treino dos últimos 12 meses, em volta de você |

Um cartão sem dado não aparece. Comida depende de você anotar num app que mande pro app Saúde, ou
pedir pra sua IA anotar pelo telo.

## Com os seus números

A sua IA precisa ler o app Saúde do iPhone. Quem faz essa ponte é o telo.

1. [Baixe o telo no iPhone](https://telo.health/get?c=github-fitness), crie a conta e envie o histórico.
2. Volte pra pasta na sua IA e escreva `Monta o meu fitness OS.` Ela conecta o telo, você entra com o
   mesmo e-mail do app, e ela preenche a página.
3. Quando quiser números novos: `Atualiza o meu fitness OS.`

Vale qualquer relógio que mande os dados pro app Saúde.

<details>
<summary>Pelo Terminal</summary>

```bash
git clone https://github.com/telo-inc/fitness-os && cd fitness-os

# Claude Code
claude mcp add --transport http --scope user telo https://telo.health/mcp
claude        # digite /mcp, escolha telo e entre

# Codex
codex mcp add telo --url https://telo.health/mcp
codex mcp login telo
codex
```
</details>

## Mude do seu jeito

```
Deixa o corpo azul em todas as telas.
Tira a aba Comida e coloca Sono em primeiro.
Cria uma aba com o meu ritmo de corrida mês a mês.
```

## Bom saber

- A página e o código são gratuitos. O Claude Code pede um plano pago do Claude; use a IA que você já tem.
- O telo Free lê os últimos 7 dias: Hoje, Sono e os treinos da semana aparecem. Condicionamento, Ano e as
  semanas anteriores precisam do histórico, que é do telo Pro.
- Os seus números ficam no arquivo `data.js`, no seu computador, fora do git. A página não faz nenhuma
  chamada de rede.
- O telo guarda o histórico que o seu iPhone envia, pra sua IA poder ler. Dá pra apagar tudo pelo app.
  [Privacidade](https://telo.health/pt/privacidade)
- Prontidão e idade do fôlego são estimativas feitas na página, com a conta aberta no código. Nada aqui é
  orientação médica.

Licença MIT. A fonte é a Archivo, sob a SIL Open Font License (`assets/archivo-OFL.txt`). Sem vínculo com
Apple, Anthropic, OpenAI, Cursor ou com os organizadores das provas.
