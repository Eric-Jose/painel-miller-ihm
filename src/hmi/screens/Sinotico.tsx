import { Btn, DataHora, pos } from "../components";
import { temAgua, valvulaAberta, type Estado } from "../model";

export type AcoesSinotico = {
  parametros: () => void;
  sistema: () => void;
  camara: (i: number) => void;
  force: (i: number) => void;
  setNivel: () => void;
};

type CorTubo = "azul" | "vermelho" | "verde";
const TUBOS: Record<CorTubo, [string, string, string]> = {
  azul: ["#1f4b88", "#3f88de", "#a5cdff"],
  vermelho: ["#54210f", "#a3482c", "#dd8a66"],
  verde: ["#2c4611", "#5d8a29", "#a9d263"],
};

/** Tubo com efeito 3D; anima o fluxo no sentido do desenho */
function Tubo({ d, cor = "azul", fluxo }: { d: string; cor?: CorTubo; fluxo: boolean }) {
  const [a, b, c] = TUBOS[cor];
  return (
    <g fill="none">
      <path d={d} stroke={a} strokeWidth="13" />
      <path d={d} stroke={b} strokeWidth="9.5" />
      <path d={d} stroke={c} strokeWidth="2.5" transform="translate(-1.2,-1.2)" />
      {fluxo && <path d={d} stroke="#fff" strokeOpacity=".75" strokeWidth="3.5" className="hmi-fluxo" />}
    </g>
  );
}

/** Luva / flange. v = tubo vertical */
function Luva({ x, y, v }: { x: number; y: number; v?: boolean }) {
  return (
    <rect
      x={v ? x - 9 : x - 4.5}
      y={v ? y - 4.5 : y - 9}
      width={v ? 18 : 9}
      height={v ? 9 : 18}
      rx="1.5"
      fill="#c4cde0"
      stroke="#66718c"
    />
  );
}

function Seta({ x, y, dir }: { x: number; y: number; dir: "esq" | "cima" }) {
  return <polygon points="-8,0 7,-7 7,7" fill="#fff" transform={`translate(${x},${y}) rotate(${dir === "cima" ? 90 : 0})`} />;
}

function Rotulo({ x, y, linhas, size = 13 }: { x: number; y: number; linhas: string[]; size?: number }) {
  return (
    <text textAnchor="middle" fill="#f1f3f6" fontSize={size} fontWeight="700">
      {linhas.map((l, i) => (
        <tspan key={l} x={x} y={y + i * 14}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

export function Sinotico({
  s,
  agora,
  logado,
  on,
}: {
  s: Estado;
  agora: number;
  logado: boolean;
  on: AcoesSinotico;
}) {
  const abertas = temAgua(s) ? s.camaras.filter(valvulaAberta).length : 0;
  const fluxoEntrada = s.bombaEntrada && s.vsEntrada;
  const fluxoRetorno = s.bombaEntrada && abertas > 0;
  const fluxoSaida = abertas > 0;

  // Convenção da IHM no sinótico: vermelho = ligado, verde = parado
  const bombaE = s.bombaEntrada ? "url(#bombaLig)" : "url(#bombaDesl)";
  const bombaS = s.bombaSaida ? "url(#bombaLig)" : "url(#bombaDesl)";
  const bordaE = s.bombaEntrada ? "#5a2010" : "#35500f";
  const bordaS = s.bombaSaida ? "#5a2010" : "#35500f";
  const corSaida: CorTubo = s.bombaSaida ? "vermelho" : "verde";

  return (
    <div className="absolute inset-0" style={{ background: "linear-gradient(180deg,#15171c 0%,#08090b 55%,#101114 100%)" }}>
      <svg className="absolute inset-0" width="800" height="480" viewBox="0 0 800 480">
        <defs>
          <linearGradient id="tanque" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#625e10" />
            <stop offset=".2" stopColor="#a19b21" />
            <stop offset=".47" stopColor="#e0d94f" />
            <stop offset=".65" stopColor="#c6be39" />
            <stop offset="1" stopColor="#6b6713" />
          </linearGradient>
          <linearGradient id="trocador" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#777214" />
            <stop offset=".35" stopColor="#d5ce48" />
            <stop offset=".7" stopColor="#aaa32a" />
            <stop offset="1" stopColor="#57530d" />
          </linearGradient>
          <linearGradient id="perna" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#56647f" />
            <stop offset=".45" stopColor="#ccd8f0" />
            <stop offset="1" stopColor="#59678a" />
          </linearGradient>
          <radialGradient id="bombaLig" cx=".4" cy=".35" r=".75">
            <stop offset="0" stopColor="#dd7a55" />
            <stop offset="1" stopColor="#8a351d" />
          </radialGradient>
          <radialGradient id="bombaDesl" cx=".4" cy=".35" r=".75">
            <stop offset="0" stopColor="#b2d862" />
            <stop offset="1" stopColor="#4c761f" />
          </radialGradient>
        </defs>

        {/* logotipo da tela */}
        <g fill="#eef1f6">
          <circle cx="22" cy="25" r="12" fill="none" stroke="#eef1f6" strokeWidth="2.5" />
          <text x="22" y="31" textAnchor="middle" fontSize="17" fontWeight="900" fontStyle="italic">
            F
          </text>
          <text x="39" y="33" fontSize="22" fontWeight="900" fontStyle="italic">
            Frigoria
          </text>
        </g>
        <text x="400" y="33" textAnchor="middle" fill="#fff" fontSize="25" fontWeight="700">
          SINÓTICO
        </text>

        {/* ---------- tubulações ---------- */}
        <Tubo d="M 800 69 H 461" fluxo={fluxoEntrada} />
        <Tubo d="M 542 384 V 91 Q 542 69 520 69 H 461" fluxo={fluxoRetorno} />
        <Tubo d="M 339 104 H 252 Q 230 104 230 126 V 163" fluxo={fluxoEntrada || fluxoRetorno} />
        <Tubo d="M 211 244 V 285 Q 211 307 233 307 H 292" fluxo={fluxoEntrada || fluxoRetorno} />
        <Tubo d="M 292 388 H 196" cor={corSaida} fluxo={fluxoSaida} />
        <Tubo d="M 150 369 H 92" fluxo={fluxoSaida} />

        <Luva x={267} y={104} />
        <Luva x={230} y={141} v />
        <Luva x={211} y={268} v />
        <Luva x={253} y={307} />
        <Luva x={542} y={106} v />
        <Luva x={485} y={69} />
        <Luva x={783} y={69} />

        <Seta x={470} y={69} dir="esq" />
        <Seta x={574} y={69} dir="esq" />
        <Seta x={764} y={69} dir="esq" />
        <Seta x={542} y={357} dir="cima" />
        <Seta x={110} y={369} dir="esq" />

        {/* válvula de entrada */}
        <g>
          <rect x="654" y="51" width="4" height="12" fill="#c4cde0" />
          <rect x="645" y="45" width="22" height="7" rx="2" fill="#c4cde0" stroke="#66718c" />
          <rect x="634" y="61" width="45" height="16" fill={s.vsEntrada ? "#a3482c" : "#6f9c30"} stroke="#24340d" />
          <Luva x={634} y={69} />
          <Luva x={679} y={69} />
        </g>

        {/* trocador de calor */}
        <g>
          <rect x="337" y="58" width="124" height="54" rx="5" fill="url(#trocador)" />
          <rect x="344" y="112" width="110" height="8" fill="url(#tanque)" />
          <rect x="348" y="119" width="12" height="5" fill="#8f8a22" />
          <rect x="438" y="119" width="12" height="5" fill="#8f8a22" />
          <g fill="#f4f5e8" fontSize="13" fontWeight="700" textAnchor="middle">
            <text x="399" y="82">
              TROCADOR
            </text>
            <text x="399" y="97">
              DE CALOR
            </text>
          </g>
        </g>

        {/* bomba de entrada */}
        <g stroke={bordaE}>
          <rect x="220" y="168" width="20" height="22" fill={bombaE} />
          <rect x="201" y="220" width="20" height="20" fill={bombaE} />
          <circle cx="209" cy="200" r="31" fill={bombaE} />
          <circle cx="209" cy="200" r="13" fill={bombaE} strokeWidth="2" />
          {[45, 135, 225, 315].map((g) => (
            <circle key={g} cx={209 + 22 * Math.cos((g * Math.PI) / 180)} cy={200 + 22 * Math.sin((g * Math.PI) / 180)} r="2.5" fill={bordaE} />
          ))}
          <rect x="216" y="161" width="28" height="8" rx="1" fill={bombaE} />
          <rect x="197" y="238" width="28" height="8" rx="1" fill={bombaE} />
        </g>

        {/* válvula de saída (volante) */}
        <g>
          <rect x="255" y="366" width="4" height="17" fill="#c4cde0" />
          <ellipse cx="257" cy="364" rx="23" ry="6" fill={s.vsSaida ? "#8ee08e" : "#cfdcf5"} stroke="#5b6a8c" strokeWidth="1.5" />
          <Luva x={238} y={388} />
          <Luva x={278} y={388} />
        </g>

        {/* bomba de saída */}
        <g stroke={bordaS}>
          <rect x="199" y="379" width="23" height="18" fill={bombaS} />
          <rect x="149" y="360" width="27" height="18" fill={bombaS} />
          <circle cx="176" cy="388" r="30" fill={bombaS} />
          <circle cx="176" cy="388" r="12" fill={bombaS} strokeWidth="2" />
          {[45, 135, 225, 315].map((g) => (
            <circle key={g} cx={176 + 21 * Math.cos((g * Math.PI) / 180)} cy={388 + 21 * Math.sin((g * Math.PI) / 180)} r="2.5" fill={bordaS} />
          ))}
          <rect x="217" y="374" width="8" height="28" rx="1" fill={bombaS} />
          <rect x="144" y="355" width="8" height="28" rx="1" fill={bombaS} />
          {/* duto horizontal frontal da bomba */}
          <rect x="178" y="381" width="30" height="14" fill={bombaS} />
        </g>

        {/* tanque de água gelada */}
        <g>
          {[
            [339, 420, 10, 47],
            [400, 420, 10, 47],
          ].map(([x, y, w, h]) => (
            <rect key={x} x={x} y={y} width={w} height={h} fill="url(#perna)" opacity=".75" />
          ))}
          {[297, 440].map((x) => (
            <g key={x}>
              <rect x={x} y="398" width="16" height="72" fill="url(#perna)" />
              <rect x={x - 3} y="469" width="22" height="6" rx="1" fill="url(#perna)" />
            </g>
          ))}
          <polygon points="288,398 465,398 387,453 367,453" fill="url(#tanque)" />
          <rect x="288" y="289" width="177" height="110" fill="url(#tanque)" />
          <rect x="286" y="287" width="181" height="9" rx="2" fill="url(#tanque)" stroke="#eee86a" />
          <g fill="#1d1d10" fontSize="13.5" fontWeight="700" textAnchor="middle">
            <text x="377" y="314">
              TANQUE DE
            </text>
            <text x="377" y="329">
              ÁGUA GELADA
            </text>
            <text x="309" y="355" fontSize="11.5">
              ATUAL
            </text>
          </g>
          <rect x="327" y="339" width="108" height="23" fill="#070907" stroke="#5ea2f0" strokeWidth="2" />
          <text x="331" y="357" fill="#3ee23e" fontSize="18">
            {s.tempAgua.toFixed(1)}
          </text>
          <text x="429" y="357" textAnchor="end" fill="#3ee23e" fontSize="16" fontWeight="700">
            °C
          </text>
        </g>

        {/* nível */}
        <Rotulo x={377} y={224} linhas={["NÍVEL DO TANQUE"]} />
        <g fontWeight="700">
          <text x="283" y="247" fill="#f1f3f6" fontSize="13">
            ATUAL
          </text>
          <text x="328" y="248" fill="#3ee23e" fontSize="18" fontWeight="400">
            {s.nivel.toFixed(1)}
          </text>
          <text x="409" y="248" fill="#3ee23e" fontSize="17">
            %
          </text>
          {logado && (
            <text x="287" y="272" fill="#f1f3f6" fontSize="13">
              SET
            </text>
          )}
        </g>

        <Rotulo x={120} y={193} linhas={["BOMBA DE", "ENTRADA"]} />
        <Rotulo x={58} y={362} linhas={["PARA", "CÂMARAS"]} />
        <Rotulo x={176} y={434} linhas={["BOMBA DE", "SAÍDA"]} />
        <Rotulo x={253} y={420} linhas={["VÁLVULA DE", "SAÍDA"]} />
        <Rotulo x={543} y={402} linhas={["RETORNO", "CÂMARAS"]} />
        <Rotulo x={656} y={96} linhas={["VÁLVULA", "DE ENTRADA"]} />
      </svg>

      <DataHora agora={agora} />

      {!logado && (
        <Btn x={18} y={65} w={128} h={53} tom="steel" size={15} onClick={on.parametros}>
          PARÂMETROS
        </Btn>
      )}

      {logado && (
        <button
          type="button"
          onClick={on.setNivel}
          aria-label="Ajustar SET do nível do tanque"
          className="absolute flex cursor-pointer items-center justify-between border-2 bg-[#4a93ea] px-1.5 text-[16px] text-[#10182c] hover:brightness-110"
          style={{ ...pos({ x: 322, y: 257, w: 108, h: 23 }), borderColor: "#24487e #cfe0ff #cfe0ff #24487e" }}
        >
          <span className="tabular-nums">{s.setNivel.toFixed(1)}</span>
          <span className="font-bold">%</span>
        </button>
      )}

      {s.camaras.map((c, i) => {
        const y = 126 + i * 43;
        return (
          <div key={i}>
            {logado && (
              <Btn
                x={594}
                y={y}
                w={63}
                h={39}
                tom={c.force ? "green" : "red"}
                size={12.5}
                pressed={c.force}
                label={`Force câmara ${i + 1} ${c.force ? "ligado" : "desligado"}`}
                onClick={() => on.force(i)}
              >
                <span>FORCE</span>
                <span>{c.force ? "ON" : "OFF"}</span>
              </Btn>
            )}
            <Btn x={662} y={y} w={128} h={39} tom="steel" size={17} onClick={() => on.camara(i)}>
              CÂMARA {i + 1}
            </Btn>
          </div>
        );
      })}

      <Btn x={661} y={412} w={130} h={63} tom="steel" size={18} onClick={on.sistema}>
        SISTEMA
      </Btn>
    </div>
  );
}
