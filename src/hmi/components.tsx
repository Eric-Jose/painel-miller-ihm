import type { CSSProperties, ReactNode } from "react";
import { cn } from "../utils/cn";
import { fmtData, fmtHora } from "./model";

export type Caixa = { x: number; y: number; w: number; h: number };
export const pos = ({ x, y, w, h }: Caixa): CSSProperties => ({ left: x, top: y, width: w, height: h });

export type Tom = "silver" | "steel" | "red" | "green" | "dark";

/** Botão com relevo, posicionado nas coordenadas da tela 800×480 */
export function Btn({
  x,
  y,
  w,
  h,
  tom,
  size = 14,
  onClick,
  children,
  label,
  pressed,
  className,
}: Caixa & {
  tom: Tom;
  size?: number;
  onClick: () => void;
  children: ReactNode;
  label?: string;
  pressed?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      className={cn("hmi-btn absolute", `hmi-${tom}`, className)}
      style={{ ...pos({ x, y, w, h }), fontSize: size }}
    >
      {children}
    </button>
  );
}

/** Texto em posição absoluta, centralizado em (cx, cy) */
export function Texto({
  cx,
  cy,
  size = 14,
  children,
  className,
}: {
  cx: number;
  cy: number;
  size?: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center font-bold text-white", className)}
      style={{ left: cx, top: cy, fontSize: size, textShadow: "1px 1px 2px rgba(0,0,0,.55)" }}
    >
      {children}
    </div>
  );
}

/** Visor: rótulo prata + caixa preta com dígitos verdes */
export function Visor({
  x,
  y,
  w,
  labelH = 31,
  h = 48,
  label,
  valor,
  unidade,
  size = 28,
}: {
  x: number;
  y: number;
  w: number;
  labelH?: number;
  h?: number;
  label: ReactNode;
  valor: string;
  unidade?: string;
  size?: number;
}) {
  return (
    <div className="absolute" style={{ left: x, top: y, width: w }}>
      <div
        className="flex items-center justify-center text-center font-bold italic leading-[1.1] text-[#2c3140]"
        style={{ height: labelH, fontSize: 13, background: "linear-gradient(180deg,#dde2ee,#b4bdd2)" }}
      >
        {label}
      </div>
      <div className="relative bg-[#070907]" style={{ height: h }}>
        <span className="absolute bottom-[5px] left-[5px] tabular-nums text-[#3ee23e]" style={{ fontSize: size, lineHeight: 1 }}>
          {valor}
        </span>
        {unidade && <span className="absolute right-[12px] top-[7px] text-[17px] font-bold text-[#3ee23e]">{unidade}</span>}
      </div>
    </div>
  );
}

export function DataHora({ agora }: { agora: number }) {
  return (
    <>
      <Texto cx={618} cy={24} size={17}>
        {fmtData(agora)}
      </Texto>
      <Texto cx={728} cy={24} size={17}>
        {fmtHora(agora)}
      </Texto>
    </>
  );
}

/** Status da comunicação, no lugar da antiga mensagem de erro */
export function BarraStatus() {
  return (
    <div
      className="absolute z-20 flex items-center gap-2.5 border-2 px-3 text-[14px] font-bold text-white"
      style={{
        ...pos({ x: 135, y: 456, w: 520, h: 23 }),
        background: "linear-gradient(180deg,#6a7796 0%,#46536f 50%,#323d58 100%)",
        borderColor: "#aab4cc #4a5470 #4a5470 #aab4cc",
      }}
    >
      <span className="h-[11px] w-[11px] shrink-0 rounded-full bg-[#3ee23e] shadow-[0_0_6px_2px_rgba(62,226,62,.65)]" />
      TCP OK — Comunicação com o CLP ativa (simulada)
    </div>
  );
}
