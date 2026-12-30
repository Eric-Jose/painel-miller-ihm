# Painel MILLER — IHM de Aspersão de Carcaças (Simulador)

Replica em **React + Vite + Tailwind** da IHM do sistema de aspersão de carcaças de um frigorífico (inspirado nas telas Delta das fotos), com as telas **SISTEMA**, **SINÓTICO**, **CÂMARA 1–6** e **HISTÓRICO**. Todos os botões são funcionais e a simulação roda em tempo real no navegador.

> ⚠️ **Simulador com dados fictícios.** Este projeto **não está conectado a um CLP real** e **não comanda o equipamento da fábrica**. O status “TCP OK — Comunicação com o CLP ativa (simulada)” é apenas visual. O defeito “TCP Read Error 22” do IHM físico deve ser tratado pela manutenção (rede/IP/CLP).

## ▶️ Usar sem instalar nada

Abra o arquivo único [`public/MILLER-IHM-Aspersao.html`](public/MILLER-IHM-Aspersao.html) com duplo clique (Chrome, Edge ou Firefox). Ele é autocontido e funciona **offline** — basta copiá-lo para o computador da fábrica (pendrive, e-mail ou WhatsApp Web).

- **Senha dos parâmetros:** `12345678`
  - Tempo de **repouso** (antes “tempo desligado”), tempo ligado e total de aspersões;
  - FORCE das câmaras;
  - SET do nível do tanque;
  - Data/hora (botão RCT), que pede a senha a cada uso.
- Botões de operação (bombas, válvulas VS, CICLO das câmaras e AUTO) não pedem senha.

## 🧑‍💻 Desenvolvimento

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm run build    # gera dist/index.html (arquivo único, JS/CSS inline)
npm run preview  # serve o build localmente
```

## 🗂️ Estrutura

- `src/App.tsx` — estado global, navegação entre telas e teclados
- `src/hmi/model.ts` — modelo, reducer e simulação (ciclos de aspersão, tanque, temperaturas, eventos)
- `src/hmi/screens/Sistema.tsx` — tela inicial no estilo da IHM das fotos
- `src/hmi/screens/Sinotico.tsx` — diagrama do tanque, bombas, válvulas e tubulação em SVG
- `src/hmi/screens/Camara.tsx` — tela de cada câmara com tempos e aspersão animada
- `src/hmi/screens/Historico.tsx` — KPIs, 3 gráficos, filtros, eventos e exportação CSV
- `src/hmi/Keypad.tsx`, `src/hmi/ClockPopup.tsx` — teclado (senha/numérico) e ajuste de relógio
- `public/MILLER-IHM-Aspersao.html` — build standalone para download

## 🔌 Para ligar no CLP de verdade

É necessário:

1. Um computador na mesma rede do CLP;
2. O IP e o modelo do CLP;
3. Os endereços (tags) de temperatura da água, nível do tanque, temperaturas das câmaras, bombas, válvulas e ciclos — fornecidos pelo programador do CLP;
4. Um serviço de ponte (backend com Modbus/S7/etc.) entre o CLP e este painel, substituindo o `src/hmi/model.ts` simulado por leituras/comandos reais.
