import type { ReactNode } from "react";

export const PAINEL_W = 912;
export const PAINEL_H = 618;

/** Moldura do painel MILLER com a tela LCD 800×480, escalada (e girada no celular em pé) */
export function Bezel({
  escala,
  girado,
  onLogo,
  children,
}: {
  escala: number;
  girado: boolean;
  onLogo: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="relative mx-auto"
      style={{
        width: (girado ? PAINEL_H : PAINEL_W) * escala,
        height: (girado ? PAINEL_W : PAINEL_H) * escala,
      }}
    >
      <div
        className="hmi absolute left-0 top-0 origin-top-left"
        style={{
          width: PAINEL_W,
          height: PAINEL_H,
          transform: girado ? `translate(${PAINEL_H * escala}px,0) rotate(90deg) scale(${escala})` : `scale(${escala})`,
          background: "linear-gradient(165deg,#636864 0%,#4d524e 45%,#585d59 100%)",
          borderRadius: 14,
          boxShadow: "0 24px 60px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.25)",
        }}
      >
        <svg className="absolute inset-0" width={PAINEL_W} height={PAINEL_H} aria-hidden="true">
          {/* linha branca decorativa, interrompida pelo logotipo */}
          <path
            d="M 288 34 H 878 Q 894 34 894 50 V 584 Q 894 600 878 600 H 34 Q 18 600 18 584 V 50 Q 18 34 34 34 H 64"
            fill="none"
            stroke="#eef1ee"
            strokeWidth="2.5"
          />
          {/* logotipo MILLER */}
          <polygon points="72,54 100,10 128,54" fill="#fff" />
          <text x="100" y="49" textAnchor="middle" fill="#515652" fontSize="23" fontWeight="900">
            M
          </text>
          <text x="136" y="53" fill="#fff" fontSize="37" fontWeight="900" textLength="140" lengthAdjust="spacingAndGlyphs">
            MILLER
          </text>
        </svg>
        <button
          type="button"
          onClick={onLogo}
          aria-label="MILLER: alternar tela cheia"
          className="absolute cursor-pointer"
          style={{ left: 68, top: 8, width: 214, height: 50 }}
        />

        <div
          className="absolute overflow-hidden bg-black"
          style={{ left: 56, top: 82, width: 800, height: 480, boxShadow: "0 0 0 4px #23262a, 0 0 0 6px #6d726e" }}
        >
          {children}
          {/* reflexo do vidro */}
          <div
            className="pointer-events-none absolute inset-0 z-40"
            style={{ background: "linear-gradient(112deg,rgba(255,255,255,.07) 0%,rgba(255,255,255,.025) 30%,transparent 44%)" }}
          />
        </div>
      </div>
    </div>
  );
}
