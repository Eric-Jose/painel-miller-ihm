import { useEffect, useReducer, useState } from "react";
import { Bezel, PAINEL_H, PAINEL_W } from "./hmi/Bezel";
import { ClockPopup } from "./hmi/ClockPopup";
import { BarraStatus } from "./hmi/components";
import { Keypad } from "./hmi/Keypad";
import { estadoInicial, reducer, SENHA, temAgua, type Parametro, type Qual } from "./hmi/model";
import { CamaraTela } from "./hmi/screens/Camara";
import { Historico } from "./hmi/screens/Historico";
import { Sinotico } from "./hmi/screens/Sinotico";
import { Sistema } from "./hmi/screens/Sistema";

type Tela = { nome: "sistema" } | { nome: "sinotico" } | { nome: "historico" } | { nome: "camara"; i: number };
type Alvo = { i: number; campo: Parametro } | "nivel";
// Toda edição pede a senha de parâmetros: tempos, SET de nível, FORCE e relógio (RCT)
type Popup = { tipo: "senha"; depois?: Alvo | "rct" } | { tipo: "numero"; alvo: Alvo } | { tipo: "rct" } | null;

const FAIXAS: Record<Parametro, { titulo: string; min: number; max: number }> = {
  tLigado: { titulo: "Tempo ligado (s)", min: 1, max: 600 },
  tDesligado: { titulo: "Tempo de repouso (s)", min: 1, max: 3600 },
  total: { titulo: "Total de aspersões", min: 1, max: 999 },
};
const faixaDe = (alvo: Alvo) =>
  alvo === "nivel"
    ? { titulo: "SET nível do tanque (%)", min: 10, max: 100, inteiro: false }
    : { ...FAIXAS[alvo.campo], titulo: `Câm. ${alvo.i + 1}: ${FAIXAS[alvo.campo].titulo}`, inteiro: true };

function useJanela() {
  const [j, setJ] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const h = () => setJ({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return j;
}

function telaCheia() {
  if (document.fullscreenElement) {
    void document.exitFullscreen();
    return;
  }
  document.documentElement
    .requestFullscreen?.()
    .then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.("landscape"))
    .catch(() => undefined);
}

export default function App() {
  const [s, dispatch] = useReducer(reducer, undefined, () => estadoInicial(Date.now()));
  const [tela, setTela] = useState<Tela>({ nome: "sistema" });
  const [popup, setPopup] = useState<Popup>(null);
  const [logado, setLogado] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; id: number } | null>(null);
  const janela = useJanela();

  useEffect(() => {
    const id = setInterval(() => dispatch({ tipo: "tick", agora: Date.now() }), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const id = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(id);
  }, [aviso]);

  // alarmes novos (ex.: proteção de nível baixo) também aparecem na tela
  const alarme = s.eventos.find((e) => e.tipo === "alarme");
  const alarmeId = alarme?.id ?? 0;
  const alarmeMsg = alarme?.msg ?? "";
  useEffect(() => {
    if (alarmeId) setAviso({ texto: alarmeMsg, id: Date.now() });
  }, [alarmeId, alarmeMsg]);

  const agora = s.agora + s.relogioOffset;
  const avisar = (texto: string) => setAviso({ texto, id: Date.now() });

  const ir = (t: Tela) => {
    setTela(t);
    setPopup(null);
    setAviso(null);
    if (t.nome === "sistema" || t.nome === "historico") setLogado(false);
  };

  /* ---------- comandos (com intertravamentos) ---------- */
  const auto = () => {
    dispatch({ tipo: "auto" });
    avisar(s.auto ? "Modo manual: comande bombas e válvulas" : "Modo AUTO: bombas e válvulas automáticas");
  };

  const bomba = (q: Qual) => {
    if (s.auto) return avisar("AUTO ligado: desligue o AUTO para comandar a bomba");
    if (q === "saida" && !s.bombaSaida && s.nivelBaixo)
      return avisar("Nível baixo: encha o tanque (bomba de entrada + VS)");
    dispatch({ tipo: "bomba", qual: q });
    if (q === "entrada" && !s.bombaEntrada && !s.vsEntrada) avisar("VS de entrada fechada: abra para encher o tanque");
    if (q === "saida" && !s.bombaSaida && !s.vsSaida) avisar("VS de saída fechada: abra para enviar água às câmaras");
  };

  const vsBomba = (q: Qual) => {
    if (s.auto) return avisar("AUTO ligado: desligue o AUTO para comandar a válvula");
    dispatch({ tipo: "vsBomba", qual: q });
  };

  const avisarSemAgua = () => {
    if (!temAgua(s) && !s.auto) avisar("Sem água nas câmaras: ligue a bomba de saída e a VS dela");
  };

  const ciclo = (i: number) => {
    dispatch({ tipo: "ciclo", i });
    if (!s.camaras[i].ciclo) avisarSemAgua();
  };

  const vsCamara = (i: number) => {
    const c = s.camaras[i];
    if (c.force) return avisar(`Câmara ${i + 1} em FORCE ON: desligue no SINÓTICO > PARÂMETROS`);
    dispatch({ tipo: "vsCamara", i });
    const vaiAbrir = c.ciclo ? c.fase === "pausa" : !c.vsManual;
    if (vaiAbrir) avisarSemAgua();
  };

  const force = (i: number) => {
    dispatch({ tipo: "force", i });
    if (!s.camaras[i].force) avisarSemAgua();
  };

  const parametro = (i: number, campo: Parametro) => {
    const alvo = { i, campo };
    setPopup(logado ? { tipo: "numero", alvo } : { tipo: "senha", depois: alvo });
  };

  /* ---------- teclado ---------- */
  const enviarSenha = (v: string) => {
    if (v !== SENHA) return "Senha incorreta";
    const depois = popup?.tipo === "senha" ? popup.depois : undefined;
    // o relógio pede a senha toda vez e não libera o restante
    if (depois === "rct") {
      setPopup({ tipo: "rct" });
      return null;
    }
    setLogado(true);
    setPopup(depois ? { tipo: "numero", alvo: depois } : null);
    return null;
  };

  const enviarNumero = (alvo: Alvo) => (texto: string) => {
    const f = faixaDe(alvo);
    const v = Number(texto);
    if (!texto || !Number.isFinite(v)) return "Valor inválido";
    if (f.inteiro && !Number.isInteger(v)) return "Use um número inteiro";
    if (v < f.min || v > f.max) return `Fora da faixa: ${f.min} a ${f.max}`;
    if (alvo === "nivel") dispatch({ tipo: "setNivel", v: Math.round(v * 10) / 10 });
    else dispatch({ tipo: "parametro", i: alvo.i, campo: alvo.campo, v });
    setPopup(null);
    return null;
  };

  const girado = janela.h > janela.w && janela.w < 700;
  const escala = Math.max(
    0.2,
    Math.min(1.8, (janela.w - 16) / (girado ? PAINEL_H : PAINEL_W), (janela.h - 52) / (girado ? PAINEL_W : PAINEL_H)),
  );

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center gap-1 overflow-hidden bg-[#0d0f12] py-1">
      <h1 className="sr-only">Painel MILLER — sistema de aspersão de carcaças</h1>

      <Bezel escala={escala} girado={girado} onLogo={telaCheia}>
        {tela.nome === "sistema" && (
          <Sistema
            s={s}
            agora={agora}
            on={{
              auto,
              bomba,
              vsBomba,
              ciclo,
              vsCamara,
              rct: () => setPopup({ tipo: "senha", depois: "rct" }),
              historico: () => ir({ nome: "historico" }),
              sinotico: () => ir({ nome: "sinotico" }),
            }}
          />
        )}
        {tela.nome === "sinotico" && (
          <Sinotico
            s={s}
            agora={agora}
            logado={logado}
            on={{
              parametros: () => setPopup({ tipo: "senha" }),
              sistema: () => ir({ nome: "sistema" }),
              camara: (i) => ir({ nome: "camara", i }),
              force,
              setNivel: () => setPopup({ tipo: "numero", alvo: "nivel" }),
            }}
          />
        )}
        {tela.nome === "camara" && (
          <CamaraTela
            s={s}
            i={tela.i}
            agora={agora}
            logado={logado}
            on={{
              camara: (i) => ir({ nome: "camara", i }),
              ciclo,
              vsCamara,
              force,
              parametro,
              sinotico: () => ir({ nome: "sinotico" }),
              sistema: () => ir({ nome: "sistema" }),
            }}
          />
        )}
        {tela.nome === "historico" && (
          <Historico s={s} agora={agora} onSistema={() => ir({ nome: "sistema" })} onSinotico={() => ir({ nome: "sinotico" })} />
        )}

        <BarraStatus />

        {aviso && (
          <div
            key={aviso.id}
            role="status"
            className="pointer-events-none absolute z-20 flex items-center justify-center border-2 border-[#f4c542] bg-[#1d2235]/95 px-3 text-center text-[15px] font-bold leading-tight text-[#ffe38a] shadow-lg"
            style={{ left: 20, top: 70, width: 464, height: 50 }}
          >
            {aviso.texto}
          </div>
        )}

        {popup?.tipo === "senha" && (
          <Keypad key="senha" modo="senha" titulo="Password" onFechar={() => setPopup(null)} onEnter={enviarSenha} />
        )}
        {popup?.tipo === "numero" && (
          <Keypad
            key="numero"
            modo="numero"
            titulo={faixaDe(popup.alvo).titulo}
            dica={`${faixaDe(popup.alvo).min} a ${faixaDe(popup.alvo).max}`}
            onFechar={() => setPopup(null)}
            onEnter={enviarNumero(popup.alvo)}
          />
        )}
        {popup?.tipo === "rct" && (
          <ClockPopup
            agora={agora}
            onFechar={() => setPopup(null)}
            onSalvar={(offset) => {
              dispatch({ tipo: "relogio", offset });
              setPopup(null);
            }}
          />
        )}
      </Bezel>

      <footer className="flex flex-wrap items-center justify-center gap-2 px-2 pb-1 pt-0.5">
        <a
          href="MILLER-IHM-Aspersao.html"
          download="MILLER-IHM-Aspersao.html"
          className="rounded-lg border border-emerald-300/50 bg-emerald-500 px-4 py-1.5 text-[13px] font-extrabold text-slate-950 shadow hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          ⬇ BAIXAR PAINEL PARA USAR OFFLINE
        </a>
        <button
          type="button"
          onClick={telaCheia}
          className="rounded-lg border border-slate-500 bg-slate-700/80 px-3 py-1.5 text-[13px] font-bold text-white hover:bg-slate-600 focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          ⛶ TELA CHEIA
        </button>
        <span className="hidden text-[12px] text-slate-400 md:inline">
          Arquivo único: salve e dê duplo clique para abrir no navegador do computador.
        </span>
      </footer>
    </main>
  );
}
