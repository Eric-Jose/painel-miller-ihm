import { Btn, DataHora, Texto, Visor } from "../components";
import { valvulaAberta, type Estado, type Qual } from "../model";

export type AcoesSistema = {
  auto: () => void;
  bomba: (q: Qual) => void;
  vsBomba: (q: Qual) => void;
  ciclo: (i: number) => void;
  vsCamara: (i: number) => void;
  rct: () => void;
  historico: () => void;
  sinotico: () => void;
};

const BOMBAS = [
  { q: "entrada" as const, nome: "BOMBA DE ENTRADA", x: 125, y: 284, w: 320, h: 45 },
  { q: "saida" as const, nome: "BOMBA DE SAÍDA", x: 123, y: 379, w: 322, h: 47 },
];

export function Sistema({ s, agora, on }: { s: Estado; agora: number; on: AcoesSistema }) {
  return (
    <div
      className="absolute inset-0"
      style={{ background: "linear-gradient(180deg,#264a7c 0%,#3a76bd 28%,#4a9bea 58%,#2d76c4 80%,#154278 100%)" }}
    >
      <Texto cx={400} cy={44} size={27}>
        SISTEMA
      </Texto>
      <DataHora agora={agora} />

      <Visor x={76} y={139} w={162} label={<>TEMPERATURA DA<br />ÁGUA</>} valor={s.tempAgua.toFixed(1)} unidade="°C" />
      <Visor x={294} y={142} w={149} label={<>NÍVEL DO<br />TANQUE</>} valor={String(Math.round(s.nivel))} unidade="%" />

      {BOMBAS.map((b) => {
        const ligada = b.q === "entrada" ? s.bombaEntrada : s.bombaSaida;
        const vs = b.q === "entrada" ? s.vsEntrada : s.vsSaida;
        return (
          <div key={b.q}>
            <Btn x={b.x} y={b.y} w={b.w} h={b.h} tom={ligada ? "green" : "red"} size={18} pressed={ligada} onClick={() => on.bomba(b.q)}>
              <span>{b.nome}</span>
              <span>{ligada ? "LIGADA" : "DESLIGADA"}</span>
            </Btn>
            <Btn
              x={455}
              y={b.y - 1}
              w={39}
              h={b.h + 1}
              tom={vs ? "green" : "red"}
              size={14}
              pressed={vs}
              label={`Válvula ${b.q === "entrada" ? "de entrada" : "de saída"} ${vs ? "aberta" : "fechada"}`}
              onClick={() => on.vsBomba(b.q)}
            >
              <span>VS</span>
              <span>{vs ? "ON" : "OFF"}</span>
            </Btn>
          </div>
        );
      })}

      {s.camaras.map((c, i) => {
        const y = 99 + i * 51;
        const vs = valvulaAberta(c);
        return (
          <div key={i}>
            <Btn x={498} y={y} w={130} h={45} tom={c.ciclo ? "red" : "silver"} size={15} pressed={c.ciclo} onClick={() => on.ciclo(i)}>
              <span>CÂMARA {i + 1}</span>
              <span>CICLO {c.ciclo ? "ON" : "OFF"}</span>
            </Btn>
            <Btn
              x={630}
              y={y}
              w={33}
              h={45}
              tom={vs ? "green" : "red"}
              size={12}
              pressed={vs}
              label={`Válvula da câmara ${i + 1} ${vs ? "aberta" : "fechada"}`}
              onClick={() => on.vsCamara(i)}
            >
              <span>VS</span>
              <span>{vs ? "ON" : "OFF"}</span>
            </Btn>
          </div>
        );
      })}

      <Btn x={690} y={99} w={84} h={45} tom="steel" size={15} onClick={on.rct}>
        RCT
      </Btn>
      <Btn x={670} y={288} w={117} h={60} tom="silver" size={17} onClick={on.historico}>
        HISTÓRICO
      </Btn>

      <Btn x={7} y={381} w={109} h={49} tom={s.auto ? "green" : "silver"} size={17} pressed={s.auto} onClick={on.auto}>
        <span>AUTO</span>
        <span>{s.auto ? "ON" : "OFF"}</span>
      </Btn>
      <Btn x={668} y={413} w={119} h={63} tom="silver" size={16} onClick={on.sinotico}>
        SINÓTICO
      </Btn>
    </div>
  );
}
