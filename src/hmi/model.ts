/* =====================================================================
   Modelo do sistema de aspersão de carcaças.
   Não há conexão com um CLP real: os valores são simulados no navegador.
   ===================================================================== */

export const SENHA = "12345678";

export type Fase = "aspersao" | "pausa";

export interface Camara {
  ciclo: boolean;
  vsManual: boolean;
  force: boolean;
  fase: Fase;
  resta: number; // s restantes na fase
  feitas: number; // aspersões concluídas no ciclo
  tLigado: number; // s
  tDesligado: number; // s
  total: number; // aspersões por ciclo
  temp: number; // temperatura ambiente °C
  inicioAsp: number | null;
}

export interface Amostra {
  t: number;
  agua: number;
  nivel: number;
  amb: number[];
}

export interface Aspersao {
  t: number;
  camara: number;
  seg: number;
}

export interface Evento {
  id: number;
  t: number;
  camara: number | null;
  msg: string;
  tipo: "comando" | "ciclo" | "alarme";
}

export interface Estado {
  agora: number;
  relogioOffset: number;
  auto: boolean;
  bombaEntrada: boolean;
  vsEntrada: boolean;
  bombaSaida: boolean;
  vsSaida: boolean;
  camaras: Camara[];
  nivel: number;
  nivelBaixo: boolean;
  setNivel: number;
  tempAgua: number;
  amostras: Amostra[];
  aspersoes: Aspersao[];
  eventos: Evento[];
  seq: number;
}

export type Qual = "entrada" | "saida";
export type Parametro = "tLigado" | "tDesligado" | "total";

export type Acao =
  | { tipo: "tick"; agora: number }
  | { tipo: "auto" }
  | { tipo: "bomba"; qual: Qual }
  | { tipo: "vsBomba"; qual: Qual }
  | { tipo: "ciclo"; i: number }
  | { tipo: "vsCamara"; i: number }
  | { tipo: "force"; i: number }
  | { tipo: "setNivel"; v: number }
  | { tipo: "parametro"; i: number; campo: Parametro; v: number }
  | { tipo: "relogio"; offset: number };

/* ---------------- Seletores ---------------- */
export const valvulaAberta = (c: Camara) => c.force || c.vsManual || (c.ciclo && c.fase === "aspersao");
export const temAgua = (s: Estado) => s.bombaSaida && s.vsSaida && s.nivel > 0;
export const aspergindo = (s: Estado, c: Camara) => valvulaAberta(c) && temAgua(s);

const r1 = (v: number) => Math.round(v * 10) / 10;

/* ---------------- Estado inicial ---------------- */
function camara(p: Partial<Camara>): Camara {
  return {
    ciclo: false,
    vsManual: false,
    force: false,
    fase: "pausa",
    resta: 0,
    feitas: 0,
    tLigado: 10,
    tDesligado: 20,
    total: 48,
    temp: 1.8,
    inicioAsp: null,
    ...p,
  };
}

export function estadoInicial(agora: number): Estado {
  return {
    agora,
    relogioOffset: 0,
    auto: false,
    bombaEntrada: false,
    vsEntrada: false,
    bombaSaida: true,
    vsSaida: false,
    camaras: [
      camara({ temp: 1.8 }),
      camara({ temp: 2.1 }),
      camara({ temp: 3.6, ciclo: true, resta: 14 }),
      camara({ temp: 3.4, ciclo: true, resta: 6 }),
      camara({ temp: 1.6 }),
      camara({ temp: 1.9 }),
    ],
    nivel: 9,
    nivelBaixo: false,
    setNivel: 80,
    tempAgua: 2.0,
    amostras: [],
    aspersoes: [],
    eventos: [],
    seq: 1,
  };
}

/* ---------------- Eventos ---------------- */
type NovoEvento = [number | null, Evento["tipo"], string];

function registrar(s: Estado, novos: NovoEvento[]): Estado {
  if (!novos.length) return s;
  let seq = s.seq;
  const lista = novos.map(([camaraIdx, tipo, msg]) => ({ id: seq++, t: s.agora, camara: camaraIdx, tipo, msg }));
  return { ...s, seq, eventos: [...lista.reverse(), ...s.eventos].slice(0, 300) };
}

function trocarCamara(s: Estado, i: number, patch: Partial<Camara>): Estado {
  return { ...s, camaras: s.camaras.map((c, k) => (k === i ? { ...c, ...patch } : c)) };
}

/* ---------------- Ciclo de 1 segundo ---------------- */
function tick(s: Estado, agora: number): Estado {
  const novos: NovoEvento[] = [];

  // 1) ciclos de aspersão
  let camaras = s.camaras.map((c, i) => {
    if (!c.ciclo) return c;
    let { fase, resta, feitas } = c;
    let ciclo: boolean = c.ciclo;
    resta -= 1;
    // total reduzido pelo operador abaixo do já realizado
    if (feitas >= c.total) {
      novos.push([i, "ciclo", `Ciclo concluído (${feitas} aspersões)`]);
      return { ...c, ciclo: false, fase: "pausa" as Fase, resta: 0 };
    }
    if (resta <= 0) {
      if (fase === "aspersao") {
        feitas += 1;
        fase = "pausa";
        resta = c.tDesligado;
        if (feitas >= c.total) {
          ciclo = false;
          resta = 0;
          novos.push([i, "ciclo", `Ciclo concluído (${feitas} aspersões)`]);
        }
      } else {
        fase = "aspersao";
        resta = c.tLigado;
      }
    }
    return { ...c, ciclo, fase, resta, feitas };
  });

  let { bombaEntrada, vsEntrada, bombaSaida, vsSaida, nivelBaixo, nivel } = s;

  // 2) proteção de nível
  if (nivel <= 3) nivelBaixo = true;
  else if (nivel >= 8) nivelBaixo = false;

  // 3) modo automático
  if (s.auto) {
    const demanda = camaras.some((c) => c.ciclo || c.force || c.vsManual);
    bombaSaida = demanda && !nivelBaixo;
    vsSaida = bombaSaida;
    if (nivel < s.setNivel - 10) bombaEntrada = true;
    else if (nivel >= s.setNivel) bombaEntrada = false;
    vsEntrada = bombaEntrada;
    if (bombaEntrada !== s.bombaEntrada) {
      novos.push([null, "comando", `AUTO: bomba de entrada ${bombaEntrada ? "LIGADA" : "DESLIGADA"}`]);
    }
    if (bombaSaida !== s.bombaSaida) {
      novos.push([null, "comando", `AUTO: bomba de saída ${bombaSaida ? "LIGADA" : "DESLIGADA"}`]);
    }
  }
  if (nivelBaixo && bombaSaida) {
    bombaSaida = false;
    novos.push([null, "alarme", "Nível baixo do tanque: bomba de saída desligada"]);
  }

  // 4) tanque e temperaturas
  const comAgua = bombaSaida && vsSaida && nivel > 0;
  const abertas = comAgua ? camaras.filter(valvulaAberta).length : 0;
  const enchimento = bombaEntrada ? (vsEntrada ? 1.5 : 0) + 0.1 * abertas : 0;
  nivel = Math.min(100, Math.max(0, nivel + enchimento - 0.25 * abertas));

  const alvoAgua = (bombaEntrada ? 1.4 : 3.0) + abertas * 0.25;
  const tempAgua = s.tempAgua + (alvoAgua - s.tempAgua) * 0.04 + (Math.random() - 0.5) * 0.08;

  // 5) temperatura ambiente + registro das aspersões
  const novasAsp: Aspersao[] = [];
  camaras = camaras.map((c, i) => {
    const molhando = comAgua && valvulaAberta(c);
    const alvo = c.ciclo ? (molhando ? 2.4 : 3.3) : 1.8;
    const temp = c.temp + (alvo - c.temp) * 0.03 + (Math.random() - 0.5) * 0.12;
    let inicioAsp = c.inicioAsp;
    if (molhando && inicioAsp === null) inicioAsp = agora;
    if (!molhando && inicioAsp !== null) {
      novasAsp.push({ t: inicioAsp, camara: i, seg: Math.max(1, Math.round((agora - inicioAsp) / 1000)) });
      inicioAsp = null;
    }
    return { ...c, temp, inicioAsp };
  });

  // 6) amostra a cada 2 s
  let amostras = s.amostras;
  const ultima = amostras[amostras.length - 1];
  if (!ultima || agora - ultima.t >= 2000) {
    amostras = [
      ...amostras,
      { t: agora, agua: r1(tempAgua), nivel: r1(nivel), amb: camaras.map((c) => r1(c.temp)) },
    ].slice(-1500);
  }

  return registrar(
    {
      ...s,
      agora,
      camaras,
      bombaEntrada,
      vsEntrada,
      bombaSaida,
      vsSaida,
      nivel,
      nivelBaixo,
      tempAgua,
      amostras,
      aspersoes: novasAsp.length ? [...s.aspersoes, ...novasAsp].slice(-2000) : s.aspersoes,
    },
    novos,
  );
}

/* ---------------- Reducer ---------------- */
export function reducer(s: Estado, a: Acao): Estado {
  switch (a.tipo) {
    case "tick":
      return tick(s, a.agora);

    case "auto":
      return registrar({ ...s, auto: !s.auto }, [[null, "comando", `Modo AUTO ${s.auto ? "desligado" : "ligado"}`]]);

    case "bomba": {
      const ent = a.qual === "entrada";
      const ligar = ent ? !s.bombaEntrada : !s.bombaSaida;
      return registrar(ent ? { ...s, bombaEntrada: ligar } : { ...s, bombaSaida: ligar }, [
        [null, "comando", `Bomba de ${ent ? "entrada" : "saída"} ${ligar ? "LIGADA" : "DESLIGADA"}`],
      ]);
    }

    case "vsBomba": {
      const ent = a.qual === "entrada";
      const abrir = ent ? !s.vsEntrada : !s.vsSaida;
      return registrar(ent ? { ...s, vsEntrada: abrir } : { ...s, vsSaida: abrir }, [
        [null, "comando", `Válvula de ${ent ? "entrada" : "saída"} ${abrir ? "ABERTA" : "FECHADA"}`],
      ]);
    }

    case "ciclo": {
      const c = s.camaras[a.i];
      const ligar = !c.ciclo;
      const prox = trocarCamara(
        s,
        a.i,
        ligar
          ? { ciclo: true, vsManual: false, fase: "aspersao", resta: c.tLigado, feitas: 0 }
          : { ciclo: false, fase: "pausa", resta: 0 },
      );
      return registrar(prox, [[a.i, "ciclo", `Ciclo de aspersão ${ligar ? "iniciado" : "parado"}`]]);
    }

    case "vsCamara": {
      const c = s.camaras[a.i];
      if (c.force) return s;
      if (c.ciclo) {
        // em ciclo: antecipa a próxima fase
        if (c.fase === "pausa") {
          return registrar(trocarCamara(s, a.i, { fase: "aspersao", resta: c.tLigado }), [
            [a.i, "comando", "Válvula aberta manualmente (antecipou aspersão)"],
          ]);
        }
        const feitas = c.feitas + 1;
        const fim = feitas >= c.total;
        return registrar(trocarCamara(s, a.i, { fase: "pausa", resta: fim ? 0 : c.tDesligado, feitas, ciclo: !fim }), [
          [a.i, "comando", "Válvula fechada manualmente"],
        ]);
      }
      return registrar(trocarCamara(s, a.i, { vsManual: !c.vsManual }), [
        [a.i, "comando", `Válvula ${c.vsManual ? "fechada" : "aberta"} manualmente`],
      ]);
    }

    case "force": {
      const c = s.camaras[a.i];
      return registrar(trocarCamara(s, a.i, { force: !c.force }), [
        [a.i, "comando", `FORCE ${c.force ? "desligado" : "ligado"}`],
      ]);
    }

    case "setNivel":
      return registrar({ ...s, setNivel: a.v }, [[null, "comando", `SET do nível do tanque: ${a.v.toFixed(1)} %`]]);

    case "parametro": {
      const nomes: Record<Parametro, string> = {
        tLigado: "Tempo ligado",
        tDesligado: "Tempo de repouso",
        total: "Total de aspersões",
      };
      return registrar(trocarCamara(s, a.i, { [a.campo]: a.v }), [
        [a.i, "comando", `${nomes[a.campo]} alterado para ${a.v}${a.campo === "total" ? "" : " s"}`],
      ]);
    }

    case "relogio":
      return registrar({ ...s, relogioOffset: a.offset }, [[null, "comando", "Relógio da IHM ajustado"]]);
  }
}

/* ---------------- Formatação ---------------- */
const p2 = (n: number) => String(n).padStart(2, "0");
export const fmtData = (t: number) => {
  const d = new Date(t);
  return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
};
export const fmtHora = (t: number) => {
  const d = new Date(t);
  return `${p2(d.getHours())}:${p2(d.getMinutes())}`;
};
export const fmtHoraSeg = (t: number) => `${fmtHora(t)}:${p2(new Date(t).getSeconds())}`;
export const fmtDuracao = (seg: number) => {
  const m = Math.floor(seg / 60);
  return m > 0 ? `${m}m ${p2(Math.round(seg % 60))}s` : `${Math.round(seg)}s`;
};
