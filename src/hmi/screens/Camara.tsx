import { Btn, DataHora, Texto, Visor, pos } from "../components";
import { aspergindo, temAgua, valvulaAberta, type Estado, type Parametro } from "../model";

export type AcoesCamara = {
  camara: (i: number) => void;
  ciclo: (i: number) => void;
  vsCamara: (i: number) => void;
  force: (i: number) => void;
  parametro: (i: number, campo: Parametro) => void;
  sinotico: () => void;
  sistema: () => void;
};

const CAMPOS: { campo: Parametro; rotulo: string; un: string }[] = [
  { campo: "tLigado", rotulo: "TEMPO LIGADO", un: "s" },
  { campo: "tDesligado", rotulo: "TEMPO DE REPOUSO", un: "s" },
  { campo: "total", rotulo: "TOTAL DE ASPERSÕES", un: "" },
];

/** Indica campo bloqueado até digitar a senha de parâmetros */
function Cadeado() {
  return (
    <svg className="absolute right-1.5 top-1/2 -translate-y-1/2" width="13" height="15" viewBox="0 0 13 15" aria-hidden="true">
      <path d="M3 7V4.5a3.5 3.5 0 0 1 7 0V7" fill="none" stroke="#59617a" strokeWidth="1.8" />
      <rect x="1" y="7" width="11" height="7.5" rx="1.2" fill="#59617a" />
    </svg>
  );
}

/** Trilho com carcaças e bicos aspersores */
function Aspersao({ ativo }: { ativo: boolean }) {
  return (
    <svg className="absolute" style={pos({ x: 350, y: 200, w: 292, h: 180 })} viewBox="0 0 292 180" aria-hidden="true">
      <rect width="292" height="180" rx="4" fill="#0b1a2e" opacity=".82" />
      <rect x="10" y="12" width="272" height="6" fill="#aab6cc" />
      <rect x="10" y="30" width="272" height="3" fill="#3f88de" />
      {[28, 98, 195, 265].map((x) => (
        <g key={x}>
          <polygon points={`${x - 5},33 ${x + 5},33 ${x + 2},41 ${x - 2},41`} fill="#c4cde0" />
          {ativo &&
            [-18, -9, 0, 9, 18].map((dx, k) => (
              <line
                key={dx}
                x1={x + dx * 0.4}
                y1={43}
                x2={x + dx * 0.65}
                y2={52}
                stroke="#8fd0ff"
                strokeWidth="2"
                strokeLinecap="round"
                className="hmi-gota"
                style={{ animationDelay: `${-((k * 0.17 + x * 0.003) % 0.8)}s` }}
              />
            ))}
        </g>
      ))}
      {[62, 146, 230].map((x) => (
        <g key={x} transform={`translate(${x},18)`}>
          <path d="M0 0v22" stroke="#aab6cc" strokeWidth="3" />
          <path
            d="M-3 20 C3 20 6 30 7 40 C16 52 24 62 21 80 C20 92 14 96 17 110 C19 124 11 140 4 148 C0 152 -6 150 -7 142 C-11 128 -21 118 -20 100 C-20 84 -13 78 -13 66 C-13 50 -7 36 -6 26 Z"
            fill="#b4544a"
            stroke="#7c2f29"
          />
          <path d="M2 44 C10 62 6 82 9 98 M-8 76 C-12 96 -4 112 -2 134 M4 108 C8 120 4 132 1 140" fill="none" stroke="#ecd3c4" strokeWidth="3" opacity=".8" />
        </g>
      ))}
    </svg>
  );
}

export function CamaraTela({
  s,
  i,
  agora,
  logado,
  on,
}: {
  s: Estado;
  i: number;
  agora: number;
  logado: boolean;
  on: AcoesCamara;
}) {
  const c = s.camaras[i];
  const aberta = valvulaAberta(c);
  const molhando = aspergindo(s, c);
  const contagem = c.ciclo ? `${String(Math.floor(c.resta / 60)).padStart(2, "0")}:${String(c.resta % 60).padStart(2, "0")}` : "--:--";

  let status: { txt: string; bg: string };
  if (aberta && !temAgua(s)) {
    const motivo = !s.bombaSaida ? "bomba de saída desligada" : !s.vsSaida ? "VS de saída fechada" : "tanque vazio";
    status = { txt: `VÁLVULA ABERTA SEM ÁGUA: ${motivo}`, bg: "#8c2a1c" };
  } else if (c.force) status = { txt: "FORCE ON: aspersão contínua", bg: "#4c821f" };
  else if (molhando) status = { txt: c.ciclo ? "ASPERGINDO" : "ASPERGINDO (manual)", bg: "#4c821f" };
  else if (c.ciclo) status = { txt: "CICLO EM REPOUSO", bg: "#8a6410" };
  else status = { txt: "CICLO PARADO", bg: "#46536f" };

  return (
    <div
      className="absolute inset-0"
      style={{ background: "linear-gradient(180deg,#264a7c 0%,#3a76bd 28%,#4a9bea 58%,#2d76c4 80%,#154278 100%)" }}
    >
      <Texto cx={400} cy={34} size={27}>
        CÂMARA {i + 1}
      </Texto>
      <DataHora agora={agora} />

      <Visor x={24} y={70} w={198} label={<>TEMPERATURA<br />AMBIENTE</>} valor={c.temp.toFixed(1)} unidade="°C" />
      <Visor x={234} y={70} w={196} label={<>ASPERSÕES<br />REALIZADAS</>} valor={`${c.feitas} / ${c.total}`} />
      <Visor
        x={442}
        y={70}
        w={200}
        label={!c.ciclo ? "CONTAGEM" : c.fase === "aspersao" ? <>TEMPO RESTANTE<br />LIGADO</> : <>PRÓXIMA<br />ASPERSÃO EM</>}
        valor={contagem}
      />

      <div
        role="status"
        className="absolute flex items-center justify-center border-2 border-white/60 text-[16px] font-bold text-white"
        style={{ ...pos({ x: 24, y: 157, w: 618, h: 33 }), background: status.bg }}
      >
        {status.txt}
      </div>

      {CAMPOS.map((f, k) => {
        const y = 210 + k * 58;
        return (
          <div key={f.campo}>
            <div
              className="absolute flex items-center justify-center pr-3 text-[14px] font-bold italic text-[#2c3140]"
              style={{ ...pos({ x: 24, y, w: 196, h: 40 }), background: "linear-gradient(180deg,#dde2ee,#b4bdd2)" }}
            >
              {f.rotulo}
              {!logado && <Cadeado />}
            </div>
            <button
              type="button"
              onClick={() => on.parametro(i, f.campo)}
              aria-label={`Ajustar ${f.rotulo.toLowerCase()}`}
              title={logado ? undefined : "Bloqueado: pede a senha de parâmetros"}
              className="absolute flex cursor-pointer items-center justify-between border-2 bg-[#070907] px-2 hover:bg-[#12241a]"
              style={{ ...pos({ x: 224, y, w: 112, h: 40 }), borderColor: "#5ea2f0" }}
            >
              <span className="text-[24px] tabular-nums text-[#3ee23e]">{c[f.campo]}</span>
              <span className="text-[16px] font-bold text-[#3ee23e]">{f.un}</span>
            </button>
          </div>
        );
      })}

      <Aspersao ativo={molhando} />

      <Btn x={24} y={390} w={196} h={46} tom={c.ciclo ? "red" : "silver"} size={18} pressed={c.ciclo} onClick={() => on.ciclo(i)}>
        CICLO {c.ciclo ? "ON" : "OFF"}
      </Btn>
      <Btn x={232} y={390} w={104} h={46} tom={aberta ? "green" : "red"} size={14} pressed={aberta} onClick={() => on.vsCamara(i)}>
        <span>VS</span>
        <span>{aberta ? "ON" : "OFF"}</span>
      </Btn>
      {logado && (
        <Btn x={350} y={390} w={104} h={46} tom={c.force ? "green" : "red"} size={14} pressed={c.force} onClick={() => on.force(i)}>
          <span>FORCE</span>
          <span>{c.force ? "ON" : "OFF"}</span>
        </Btn>
      )}
      <Btn x={512} y={390} w={130} h={46} tom="silver" size={16} onClick={on.sinotico}>
        SINÓTICO
      </Btn>

      {s.camaras.map((outra, k) => (
        <Btn
          key={k}
          x={662}
          y={70 + k * 53}
          w={128}
          h={47}
          tom={k === i ? "green" : outra.ciclo ? "red" : "steel"}
          size={16}
          pressed={k === i}
          onClick={() => on.camara(k)}
        >
          CÂMARA {k + 1}
        </Btn>
      ))}

      <Btn x={668} y={413} w={122} h={63} tom="silver" size={17} onClick={on.sistema}>
        SISTEMA
      </Btn>
    </div>
  );
}
