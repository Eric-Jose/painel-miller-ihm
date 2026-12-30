import { useState, type ReactNode } from "react";
import { Btn, DataHora, Texto, pos, type Caixa } from "../components";
import { fmtData, fmtDuracao, fmtHora, fmtHoraSeg, type Aspersao, type Estado } from "../model";

const CORES = ["#60a5fa", "#34d399", "#f87171", "#fbbf24", "#c084fc", "#22d3ee"];
const PERIODOS = [
  { rotulo: "5 MIN", min: 5 },
  { rotulo: "30 MIN", min: 30 },
  { rotulo: "TUDO", min: 0 },
];

function Painel({ titulo, children, ...caixa }: Caixa & { titulo: string; children: ReactNode }) {
  return (
    <div className="absolute border border-[#8fb4e8] bg-[#070d18]/90" style={pos(caixa)}>
      <div className="absolute left-2 top-1 text-[11px] font-bold tracking-wide text-[#c9d8f0]">{titulo}</div>
      {children}
    </div>
  );
}

/* ---------- Gráfico 1: área + linhas ---------- */
function Tendencia({
  pontos,
  inicio,
  fim,
}: {
  pontos: { t: number; agua: number; amb: number; nivel: number }[];
  inicio: number;
  fim: number;
}) {
  const W = 496;
  const H = 156;
  const m = { l: 30, r: 34, t: 34, b: 17 };
  const temps = pontos.flatMap((p) => [p.amb, p.agua]);
  // limites pares para o rótulo central ser inteiro
  const min = Math.floor(Math.min(0, ...temps) / 2) * 2;
  const max = Math.ceil(Math.max(6, ...temps) / 2) * 2;
  const x = (t: number) => m.l + ((t - inicio) / Math.max(1, fim - inicio)) * (W - m.l - m.r);
  const yT = (v: number) => H - m.b - ((v - min) / (max - min)) * (H - m.t - m.b);
  const yN = (v: number) => H - m.b - (v / 100) * (H - m.t - m.b);

  const linha = (sel: (p: (typeof pontos)[number]) => number, y: (v: number) => number) =>
    pontos.map((p, k) => `${k ? "L" : "M"}${x(p.t).toFixed(1)} ${y(sel(p)).toFixed(1)}`).join("");
  const nivel = linha((p) => p.nivel, yN);
  const area = pontos.length ? `${nivel}L${x(pontos[pontos.length - 1].t)} ${H - m.b}L${x(pontos[0].t)} ${H - m.b}Z` : "";

  return (
    <svg width={W} height={H} className="absolute left-0 top-0">
      {[0, 0.5, 1].map((f) => {
        const y = m.t + f * (H - m.t - m.b);
        return (
          <g key={f} fontSize="10">
            <line x1={m.l} x2={W - m.r} y1={y} y2={y} stroke="#24344f" />
            <text x={m.l - 4} y={y + 3} textAnchor="end" fill="#fdba74">
              {(max - f * (max - min)).toFixed(0)}°
            </text>
            <text x={W - m.r + 4} y={y + 3} fill="#4ade80">
              {Math.round(100 - f * 100)}%
            </text>
          </g>
        );
      })}
      {pontos.length < 2 ? (
        <text x={W / 2} y={H / 2 + 14} textAnchor="middle" fill="#8ea3c4" fontSize="12">
          Aguardando dados…
        </text>
      ) : (
        [0, 0.33, 0.66, 1].map((f) => (
          <text key={f} x={x(inicio + f * (fim - inicio))} y={H - 4} textAnchor="middle" fill="#8ea3c4" fontSize="10">
            {(fim - inicio < 300_000 ? fmtHoraSeg : fmtHora)(inicio + f * (fim - inicio))}
          </text>
        ))
      )}
      <path d={area} fill="#22c55e" opacity=".2" />
      <path d={nivel} fill="none" stroke="#4ade80" strokeWidth="1.5" />
      <path d={linha((p) => p.agua, yT)} fill="none" stroke="#38bdf8" strokeWidth="1.8" />
      <path d={linha((p) => p.amb, yT)} fill="none" stroke="#fb923c" strokeWidth="1.8" />
      <g fontSize="10" fontWeight="700">
        <text x="30" y="27" fill="#38bdf8">
          ■ Água °C
        </text>
        <text x="100" y="27" fill="#fb923c">
          ■ Ambiente °C
        </text>
        <text x="196" y="27" fill="#4ade80">
          ■ Nível %
        </text>
      </g>
    </svg>
  );
}

/* ---------- Gráfico 2: barras ---------- */
function Barras({ valores, sel, onSel }: { valores: number[]; sel: number | null; onSel: (i: number) => void }) {
  const max = Math.max(1, ...valores);
  return (
    <svg width="496" height="138" className="absolute left-0 top-0">
      {valores.map((v, i) => {
        const h = (v / max) * 84;
        const x = 36 + i * 76;
        return (
          <g key={i} className="cursor-pointer" onClick={() => onSel(i)} opacity={sel === null || sel === i ? 1 : 0.35}>
            <rect x={x - 8} y="20" width="60" height="116" fill="transparent" />
            <rect x={x} y={118 - h} width="44" height={h} fill={CORES[i]} />
            <text x={x + 22} y={114 - h} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">
              {v}
            </text>
            <text x={x + 22} y="132" textAnchor="middle" fill="#c9d8f0" fontSize="11">
              Câm. {i + 1}
            </text>
          </g>
        );
      })}
      <line x1="20" x2="484" y1="118.5" y2="118.5" stroke="#4b5f82" />
    </svg>
  );
}

/* ---------- Gráfico 3: rosca ---------- */
function Rosca({ segundos, sel }: { segundos: number[]; sel: number | null }) {
  const total = segundos.reduce((a, b) => a + b, 0);
  const R = 62;
  const C = 2 * Math.PI * R;
  let acumulado = 0;
  return (
    <svg width="270" height="304" className="absolute left-0 top-0">
      <g transform="translate(135,108) rotate(-90)" fill="none" strokeWidth="26">
        <circle r={R} stroke="#1c2942" />
        {segundos.map((v, i) => {
          if (!total || !v) return null;
          const len = (v / total) * C;
          const el = (
            <circle
              key={i}
              r={R}
              stroke={CORES[i]}
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-acumulado}
              opacity={sel === null || sel === i ? 1 : 0.3}
            />
          );
          acumulado += len;
          return el;
        })}
      </g>
      <text x="135" y="108" textAnchor="middle" fill="#fff" fontSize="19" fontWeight="700">
        {fmtDuracao(sel === null ? total : segundos[sel])}
      </text>
      <text x="135" y="124" textAnchor="middle" fill="#8ea3c4" fontSize="10">
        {sel === null ? "TOTAL" : `CÂMARA ${sel + 1}`}
      </text>
      {segundos.map((v, i) => (
        <g key={i} transform={`translate(30,${198 + i * 17})`} fontSize="11.5" opacity={sel === null || sel === i ? 1 : 0.4}>
          <rect y="-9" width="10" height="10" fill={CORES[i]} />
          <text x="17" fill="#dbe6f8">
            Câmara {i + 1}
          </text>
          <text x="152" textAnchor="end" fill="#dbe6f8">
            {fmtDuracao(v)}
          </text>
          <text x="208" textAnchor="end" fill="#8ea3c4">
            {total ? Math.round((v / total) * 100) : 0}%
          </text>
        </g>
      ))}
    </svg>
  );
}

export function Historico({
  s,
  agora,
  onSistema,
  onSinotico,
}: {
  s: Estado;
  agora: number;
  onSistema: () => void;
  onSinotico: () => void;
}) {
  const [sel, setSel] = useState<number | null>(null);
  const [periodo, setPeriodo] = useState(30);
  const [aba, setAba] = useState<"graficos" | "eventos">("graficos");
  const off = s.relogioOffset;

  // o eixo começa no primeiro dado registrado, sem espaço vazio
  const primeiro = s.amostras[0]?.t ?? s.agora;
  const inicio = periodo ? Math.max(primeiro, s.agora - periodo * 60_000) : primeiro;
  const media = (v: number[]) => v.reduce((a, b) => a + b, 0) / (v.length || 1);

  const amostras = s.amostras.filter((a) => a.t >= inicio);
  const pontos = amostras.map((a) => ({ t: a.t + off, agua: a.agua, nivel: a.nivel, amb: sel === null ? media(a.amb) : a.amb[sel] }));

  // aspersões encerradas + as que estão em andamento
  const desde = periodo ? s.agora - periodo * 60_000 : 0;
  const emAndamento: Aspersao[] = s.camaras.flatMap((c, i) =>
    c.inicioAsp === null ? [] : [{ t: c.inicioAsp, camara: i, seg: Math.max(1, Math.round((s.agora - c.inicioAsp) / 1000)) }],
  );
  const aspersoes = [...s.aspersoes, ...emAndamento].filter((a) => a.t >= desde);
  const contagem = s.camaras.map((_, i) => aspersoes.filter((a) => a.camara === i).length);
  const segundos = s.camaras.map((_, i) => aspersoes.filter((a) => a.camara === i).reduce((n, a) => n + a.seg, 0));

  const eventos = s.eventos.filter((e) => e.t >= desde && (sel === null || e.camara === sel));

  const kpis = [
    { rotulo: "TEMP. ÁGUA", valor: s.tempAgua.toFixed(1), un: "°C" },
    { rotulo: "NÍVEL TANQUE", valor: s.nivel.toFixed(1), un: "%" },
    {
      rotulo: sel === null ? "AMBIENTE (MÉDIA)" : `AMBIENTE CÂM. ${sel + 1}`,
      valor: (sel === null ? media(s.camaras.map((c) => c.temp)) : s.camaras[sel].temp).toFixed(1),
      un: "°C",
    },
    { rotulo: "ASPERSÕES", valor: String(sel === null ? contagem.reduce((a, b) => a + b, 0) : contagem[sel]), un: "" },
    { rotulo: "TEMPO ASPERGINDO", valor: fmtDuracao(sel === null ? segundos.reduce((a, b) => a + b, 0) : segundos[sel]), un: "" },
  ];

  const exportar = () => {
    const cams = sel === null ? [0, 1, 2, 3, 4, 5] : [sel];
    const num = (v: number) => v.toFixed(1).replace(".", ",");
    const linhas = [
      ["data", "hora", "temp_agua_C", "nivel_pct", ...cams.map((i) => `ambiente_camara_${i + 1}_C`)].join(";"),
      ...amostras.map((a) =>
        [fmtData(a.t + off), fmtHoraSeg(a.t + off), num(a.agua), num(a.nivel), ...cams.map((i) => num(a.amb[i]))].join(";"),
      ),
    ];
    const url = URL.createObjectURL(new Blob(["\ufeff" + linhas.join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "historico-aspersao.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="absolute inset-0" style={{ background: "linear-gradient(180deg,#1f3f6b 0%,#2f67a8 45%,#143a6b 100%)" }}>
      <Btn x={10} y={8} w={98} h={32} tom="silver" size={13} onClick={onSistema}>
        SISTEMA
      </Btn>
      <Btn x={114} y={8} w={98} h={32} tom="silver" size={13} onClick={onSinotico}>
        SINÓTICO
      </Btn>
      <Texto cx={400} cy={24} size={24}>
        HISTÓRICO
      </Texto>
      <DataHora agora={agora} />

      {[null, 0, 1, 2, 3, 4, 5].map((i) => (
        <Btn
          key={String(i)}
          x={i === null ? 10 : 72 + i * 38}
          y={47}
          w={i === null ? 58 : 34}
          h={28}
          tom={sel === i ? "green" : "silver"}
          size={12}
          pressed={sel === i}
          label={i === null ? "Todas as câmaras" : `Câmara ${i + 1}`}
          onClick={() => setSel(i)}
        >
          {i === null ? "TODAS" : i + 1}
        </Btn>
      ))}
      {PERIODOS.map((p, k) => (
        <Btn
          key={p.min}
          x={336 + k * 68}
          y={47}
          w={64}
          h={28}
          tom={periodo === p.min ? "green" : "silver"}
          size={12}
          pressed={periodo === p.min}
          onClick={() => setPeriodo(p.min)}
        >
          {p.rotulo}
        </Btn>
      ))}
      <Btn x={592} y={47} w={96} h={28} tom={aba === "graficos" ? "green" : "steel"} size={12} pressed={aba === "graficos"} onClick={() => setAba("graficos")}>
        GRÁFICOS
      </Btn>
      <Btn x={694} y={47} w={96} h={28} tom={aba === "eventos" ? "green" : "steel"} size={12} pressed={aba === "eventos"} onClick={() => setAba("eventos")}>
        EVENTOS
      </Btn>

      {kpis.map((k, n) => (
        <div key={n} className="absolute" style={pos({ x: 10 + n * 157, y: 82, w: 152, h: 52 })}>
          <div className="flex h-[18px] items-center justify-center bg-[#c5cde0] text-[11px] font-bold italic text-[#2c3140]">{k.rotulo}</div>
          <div className="flex h-[34px] items-center justify-center gap-1 bg-[#070907] text-[23px] tabular-nums text-[#3ee23e]">
            {k.valor}
            <span className="text-[14px] font-bold">{k.un}</span>
          </div>
        </div>
      ))}

      {aba === "graficos" ? (
        <>
          <Painel x={10} y={140} w={498} h={158} titulo="TENDÊNCIA: TEMPERATURAS E NÍVEL">
            <Tendencia pontos={pontos} inicio={inicio + off} fim={s.agora + off} />
          </Painel>
          <Painel x={10} y={300} w={498} h={140} titulo="ASPERSÕES POR CÂMARA">
            <Barras valores={contagem} sel={sel} onSel={(i) => setSel(sel === i ? null : i)} />
          </Painel>
          <Painel x={514} y={140} w={276} h={300} titulo="TEMPO DE ASPERSÃO">
            <Rosca segundos={segundos} sel={sel} />
          </Painel>
        </>
      ) : (
        <Painel x={10} y={140} w={780} h={300} titulo={`EVENTOS (${eventos.length})`}>
          <button
            type="button"
            onClick={exportar}
            className="hmi-btn hmi-silver absolute right-2 top-1 h-[26px] w-[130px] text-[12px]"
          >
            EXPORTAR CSV
          </button>
          <div className="absolute inset-x-2 bottom-2 top-[34px] overflow-y-auto">
            <table className="w-full border-collapse text-left text-[13px] text-[#dbe6f8]">
              <thead className="sticky top-0 bg-[#16294a] text-[11px]">
                <tr>
                  <th className="px-2 py-1">DATA / HORA</th>
                  <th className="px-2 py-1">CÂMARA</th>
                  <th className="px-2 py-1">EVENTO</th>
                </tr>
              </thead>
              <tbody>
                {eventos.map((e) => (
                  <tr key={e.id} className="border-b border-white/10">
                    <td className="whitespace-nowrap px-2 py-[3px] tabular-nums">
                      {fmtData(e.t + off)} {fmtHoraSeg(e.t + off)}
                    </td>
                    <td className="px-2 py-[3px]">{e.camara === null ? "—" : e.camara + 1}</td>
                    <td
                      className="px-2 py-[3px]"
                      style={{ color: e.tipo === "alarme" ? "#fca5a5" : e.tipo === "ciclo" ? "#86efac" : "#dbe6f8" }}
                    >
                      {e.msg}
                    </td>
                  </tr>
                ))}
                {!eventos.length && (
                  <tr>
                    <td colSpan={3} className="px-2 py-6 text-center text-[#8ea3c4]">
                      Nenhum evento neste filtro.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Painel>
      )}
    </div>
  );
}
