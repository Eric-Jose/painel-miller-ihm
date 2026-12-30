import { useCallback, useEffect, useState } from "react";
import { pos } from "./components";
import { cn } from "../utils/cn";

type Tecla = { r: string; x: number; y: number; w: number };

const COL = (c: number) => 14 + c * 72;
const LIN = (l: number) => 80 + l * 54;
const linha = (l: number, teclas: string[]): Tecla[] => teclas.map((r, c) => ({ r, x: COL(c), y: LIN(l), w: 66 }));

/* Teclado de senha — mesmo arranjo da foto */
const TECLAS_SENHA: Tecla[] = [
  ...linha(0, ["0", "1", "2", "3"]),
  { r: "DEL", x: COL(4), y: LIN(0), w: 126 },
  ...linha(1, ["4", "5", "6", "7"]),
  { r: "<", x: COL(4), y: LIN(1), w: 60 },
  { r: ">", x: COL(4) + 66, y: LIN(1), w: 60 },
  ...linha(2, ["8", "9", "A", "B"]),
  { r: "CLR", x: COL(4), y: LIN(2), w: 126 },
  ...linha(3, ["C", "D", "E", "F"]),
  { r: "ENT", x: COL(4), y: LIN(3), w: 126 },
];

/* Teclado numérico (mesmo estilo) */
const TECLAS_NUMERO: Tecla[] = [
  ...linha(0, ["7", "8", "9"]),
  { r: "<", x: COL(3), y: LIN(0), w: 66 },
  { r: "DEL", x: COL(4), y: LIN(0), w: 126 },
  ...linha(1, ["4", "5", "6"]),
  { r: ">", x: COL(3), y: LIN(1), w: 66 },
  { r: "CLR", x: COL(4), y: LIN(1), w: 126 },
  ...linha(2, ["1", "2", "3"]),
  { r: "ENT", x: COL(4), y: LIN(2), w: 126 },
  { r: "0", x: COL(0), y: LIN(3), w: 138 },
  { r: ".", x: COL(2), y: LIN(3), w: 66 },
];

export function Keypad({
  modo,
  titulo,
  dica,
  onFechar,
  onEnter,
}: {
  modo: "senha" | "numero";
  titulo: string;
  dica?: string;
  onFechar: () => void;
  /** devolve mensagem de erro, ou null se aceitou */
  onEnter: (valor: string) => string | null;
}) {
  const [edit, setEdit] = useState({ texto: "", cursor: 0 });
  const [erro, setErro] = useState<string | null>(null);
  const teclas = modo === "senha" ? TECLAS_SENHA : TECLAS_NUMERO;

  const tocar = useCallback(
    (t: string) => {
      if (t === "ENT") {
        const msg = onEnter(edit.texto);
        if (msg) {
          setErro(msg);
          setEdit({ texto: "", cursor: 0 });
        }
        return;
      }
      setErro(null);
      setEdit(({ texto, cursor }) => {
        if (t === "CLR") return { texto: "", cursor: 0 };
        if (t === "DEL") {
          return cursor === 0 ? { texto, cursor } : { texto: texto.slice(0, cursor - 1) + texto.slice(cursor), cursor: cursor - 1 };
        }
        if (t === "<") return { texto, cursor: Math.max(0, cursor - 1) };
        if (t === ">") return { texto, cursor: Math.min(texto.length, cursor + 1) };
        if (texto.length >= 10) return { texto, cursor };
        return { texto: texto.slice(0, cursor) + t + texto.slice(cursor), cursor: cursor + 1 };
      });
    },
    [edit.texto, onEnter],
  );

  /* teclado físico */
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toUpperCase();
      let t: string | null = null;
      if (k === "ESCAPE") return onFechar();
      if (k === "ENTER") t = "ENT";
      else if (k === "BACKSPACE") t = "DEL";
      else if (k === "DELETE") t = "CLR";
      else if (k === "ARROWLEFT") t = "<";
      else if (k === "ARROWRIGHT") t = ">";
      else if (k === ",") t = ".";
      else if (teclas.some((x) => x.r === k)) t = k;
      if (t && (t !== "." || modo === "numero")) {
        e.preventDefault();
        tocar(t);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [modo, teclas, tocar, onFechar]);

  const visivel = modo === "senha" ? "*".repeat(edit.texto.length) : edit.texto;

  return (
    <div className="absolute inset-0 z-30">
      <div
        role="dialog"
        aria-label={titulo}
        className="absolute border-2 shadow-[0_8px_24px_rgba(0,0,0,.6)]"
        style={{
          ...pos({ x: 194, y: 88, w: 444, h: 298 }),
          background: "linear-gradient(180deg,#8f9cc6,#7a87b3)",
          borderColor: "#c9d1ea #475072 #475072 #c9d1ea",
        }}
      >
        <div className="absolute inset-x-0 top-0 flex h-[38px] items-center justify-between bg-[#1c1f2b]/80 pl-3 pr-2">
          <span className="text-[20px] text-white">{titulo}</span>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar teclado"
            className="cursor-pointer px-2 text-[30px] font-light leading-none text-[#cfd5ea] hover:text-white"
          >
            ×
          </button>
        </div>

        <div
          className="absolute flex items-center overflow-hidden whitespace-pre border border-[#525b7f] bg-[#e6eaf7] px-2 text-[18px] text-[#2b2f3d]"
          style={{ left: 14, top: 45, width: 414, height: 27 }}
        >
          {erro ? (
            <span className="font-bold text-[#a12618]">{erro}</span>
          ) : (
            <>
              <span>{visivel.slice(0, edit.cursor)}</span>
              <span className="hmi-cursor mx-px inline-block h-[18px] w-px bg-black" />
              <span>{visivel.slice(edit.cursor)}</span>
              {!edit.texto && dica && <span className="ml-auto text-[13px] text-[#6a7290]">{dica}</span>}
            </>
          )}
        </div>

        {teclas.map((t) => (
          <button
            key={t.r}
            type="button"
            onClick={() => tocar(t.r)}
            className={cn("hmi-key absolute", t.r.length > 1 && "text-[17px]")}
            style={pos({ x: t.x - 2, y: t.y, w: t.w, h: 48 })}
          >
            {t.r}
          </button>
        ))}
      </div>
    </div>
  );
}
