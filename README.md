<div align="center">

<img src="public/icon.svg" width="112" alt="Resenha FC" />

# Resenha FC

**O placar eterno Amauro x Dodô.**

*Do PS1 de 2001 para o celular — agora com tabela, chave e artilharia de verdade.*

![React](https://img.shields.io/badge/React-19-e30613?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-0a0a0a?style=flat-square&logo=typescript&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-instalável-ffffff?style=flat-square&logo=pwa&logoColor=0a0a0a)
![Custo](https://img.shields.io/badge/custo-R%24%200-e30613?style=flat-square)

</div>

---

## ▶ PRESS START

Lá por **2001, 2002**, a resenha era assim: um PlayStation cinza, dois controles (um deles com o analógico meio frouxo), a memory card disputada a tapa e uma tarde inteira pela frente.

A gente escolhia as seleções, montava o campeonato e anotava tudo **num caderno**: tabela feita à mão, artilharia rabiscada na margem, chave do mata-mata desenhada com régua. E sempre tinha a discussão:

> — Foi gol contra, não conta pra artilharia!
> — Mas na volta foi 2 a 1, no agregado deu empate!
> — Quem ganhou mais título até hoje, afinal?

O caderno se perdeu. A rivalidade, não.

**Resenha FC** é esse caderno, finalmente organizado. A gente continua jogando no videogame; o app só cuida da parte chata — e guarda a história pra sempre.

---

## 🏆 O que tem no jogo

| | |
|---|---|
| 🏟️ **Fase de grupos** | Grupos cruzados (os times do Amauro de um lado, os do Dodô do outro — Grupo A só enfrenta o B) ou todos contra todos. Sorteio automático ou distribuição manual. |
| 📊 **Tabela com desempate** | Pontos › vitórias › saldo › gols pró › confronto direto. A zona de classificação aparece em vermelho. |
| ⚔️ **Mata-mata** | Jogo único ou ida e volta, agregado sem gol fora, pênaltis. O sistema sugere quem passa; vocês confirmam. Disputa de 3º lugar opcional. |
| 🧩 **Chaveamento desenhado** | A chave inteira na tela, do primeiro confronto até a final. |
| ⚽ **Artilharia e assistências** | Gol normal, de pênalti e contra (que conta no placar, mas não pro artilheiro). Filtros por campeonato, fase, seleção e dono. |
| 🥇 **Premiação** | Campeão, vice, 3º, artilheiro, garçom, melhor ataque, melhor defesa — com confete, claro. |
| 📜 **Histórico** | Todos os campeonatos, títulos de cada um e o retrospecto geral **Amauro x Dodô**. |
| 🛠️ **Gerenciar** | Editar resultados, reabrir campeonato, backup em JSON e confirmação antes de qualquer exclusão. |
| 📱 **Instalável** | Funciona como app no celular e no PC (PWA), até offline. Tema escuro e claro, nas cores vermelho, preto e branco. |

---

## 🎮 Como jogar (rodar localmente)

```bash
npm install
npm run dev       # abre em http://localhost:5173
```

Outros comandos:

```bash
npm test          # testes das regras (tabela, desempates, mata-mata, artilharia)
npm run lint      # oxlint
npm run build     # versão de produção, com PWA
npm run preview   # serve o build (bom para testar a instalação)
npm run icons     # regera os ícones PNG a partir de public/icon.svg
```

---

## 🧠 Por dentro do cartucho

**Stack:** Vite · React · TypeScript · Tailwind CSS · React Router · vite-plugin-pwa · Vitest

```
src/
├── domain/      regras puras: jogos, classificação, mata-mata, estatísticas (+ testes)
├── data/        camada de dados (DataSource) — hoje localStorage, em breve Firebase
├── components/  peças de interface (chave, tabela, modal, bandeiras…)
└── pages/       as telas
```

A lógica do campeonato não sabe onde os dados moram: trocar o armazenamento local pelo Firebase é trocar uma peça só.

---

## 🚀 Deploy

Todo push na `main` roda lint e build e publica no **GitHub Pages** automaticamente
(`.github/workflows/deploy.yml`). Custo: **zero**.

### Próxima fase

- [ ] Firebase (Auth + Firestore): login para os dois editarem, visitantes só assistem
- [ ] Sincronização em tempo real entre os celulares

---

## Créditos

Bandeiras: [flag-icons](https://github.com/lipis/flag-icons) (MIT), em `public/flags`.

<div align="center">

**GAME OVER?** Nunca. Só intervalo.

*Feito por Amauro, para a resenha com o Dodô.* ⚽

</div>
