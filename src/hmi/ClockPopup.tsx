import { useEffect, useState } from "react";
import { Btn, Texto, pos } from "./components";

const CAMPOS = ["DIA", "MÊS", "ANO", "HORA", "MIN"] as const;
type Partes = [number, number, number, number, number]; // dia, mês(1-12), ano, hora, minuto

const partes = (t: number): Partes => {
  const d = new Date(t);
  return [d.getDate(), d.getMonth() + 1, d.getFullYear(), d.getHours(), d.getMinutes()];
};
const diasNoMes = (mes: number, ano: number) => new Date(ano, mes, 0).getDate();
const girar = (v: number, min: number, max: number) => (v > max ? min : v < min ? max : v);

export function ClockPopup({
  agora,
  onSalvar,
  onFechar,
}: {
  agora: number;
  onSalvar: (offset: number) => void;
  onFechar: () => void;
}) {
  const [v, setV] = useState<Partes>(() => partes(agora));

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onFechar]);

  const passo = (i: number, delta: number) =>
    setV((atual) => {
      const n: Partes = [...atual];
      n[i] += delta;
      n[1] = girar(n[1], 1, 12);
      n[2] = Math.min(2099, Math.max(2000, n[2]));
      n[3] = girar(n[3], 0, 23);
      n[4] = girar(n[4], 0, 59);
      const limite = diasNoMes(n[1], n[2]);
      n[0] = i === 0 ? girar(n[0], 1, limite) : Math.min(n[0], limite);
      return n;
    });

  const salvar = () => {
    const [d, m, a, h, min] = v;
    const alvo = new Date(a, m - 1, d, h, min, new Date().getSeconds()).getTime();
    onSalvar(alvo - Date.now());
  };

  return (
    <div className="absolute inset-0 z-30">
      <div
        role="dialog"
        aria-label="Ajuste de data e hora"
        className="absolute border-2 shadow-[0_8px_24px_rgba(0,0,0,.6)]"
        style={{
          ...pos({ x: 170, y: 92, w: 460, h: 300 }),
          background: "linear-gradient(180deg,#8f9cc6,#7a87b3)",
          borderColor: "#c9d1ea #475072 #475072 #c9d1ea",
        }}
      >
        <div className="absolute inset-x-0 top-0 flex h-[38px] items-center justify-between bg-[#1c1f2b]/80 pl-3 pr-2">
          <span className="text-[18px] text-white">Ajuste de data e hora</span>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="cursor-pointer px-2 text-[30px] font-light leading-none text-white">
            ×
          </button>
        </div>
        {CAMPOS.map((nome, i) => {
          const x = 16 + i * 86;
          return (
            <div key={nome}>
              <Texto cx={x + 36} cy={58} size={13}>
                {nome}
              </Texto>
              <Btn x={x} y={72} w={72} h={42} tom="silver" size={18} label={`Aumentar ${nome}`} onClick={() => passo(i, 1)}>
                ▲
              </Btn>
              <div
                className="absolute flex items-center justify-center bg-[#070907] text-[22px] tabular-nums text-[#3ee23e]"
                style={pos({ x, y: 122, w: 72, h: 44 })}
              >
                {String(v[i]).padStart(2, "0")}
              </div>
              <Btn x={x} y={174} w={72} h={42} tom="silver" size={18} label={`Diminuir ${nome}`} onClick={() => passo(i, -1)}>
                ▼
              </Btn>
            </div>
          );
        })}
        <Btn x={16} y={236} w={130} h={46} tom="silver" size={13} onClick={() => onSalvar(0)}>
          <span>HORA</span>
          <span>AUTOMÁTICA</span>
        </Btn>
        <Btn x={174} y={236} w={126} h={46} tom="steel" size={15} onClick={onFechar}>
          CANCELAR
        </Btn>
        <Btn x={310} y={236} w={130} h={46} tom="green" size={16} onClick={salvar}>
          SALVAR
        </Btn>
      </div>
    </div>
  );
}
