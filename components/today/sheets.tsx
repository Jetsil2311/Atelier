"use client";
import Link from "next/link";
import { pieceColor, pieceFabric, pieceName } from "@/components/garments/Flatlay";
import { LookImage } from "@/components/garments/LookImage";
import { shade } from "@/components/garments/drawings";
import { TEX } from "@/components/garments/texture";
import { useApp } from "@/components/app/AppProvider";
import { relativeDay, parseDay, weatherWarning } from "@/lib/format";
import { WEEKDAYS } from "@/lib/context";
import { FABRIC_LABEL, type Outfit, type Piece } from "@/lib/types";
import type { DayWx } from "@/lib/weather";

export function PieceSheet({ piece, n }: { piece: Piece; n: number }) {
  const { closeSheet } = useApp();
  const c = pieceColor(piece), k = pieceFabric(piece), tex = TEX[k];
  const wish = piece.wish;
  return (
    <>
      <p className="eyebrow">Pieza 0{n} · {wish ? "Lista de deseos" : "En tu clóset"}</p>
      <h3>{pieceName(piece)}</h3>
      <div className="dots" aria-hidden="true">
        {[c, shade(c, -0.25), shade(c, 0.3)].map((col) => (
          <span key={col} className="swatch" style={{ background: col, ["--tex" as string]: tex }} />
        ))}
      </div>
      <dl className="facts">
        <div><dt>Tela</dt><dd>{FABRIC_LABEL[k]}</dd></div>
        <div><dt>Tono</dt><dd>{piece.item?.colorName ?? wish?.colorName}</dd></div>
        {wish ? (
          <div><dt>Si la consigues</dt><dd>{wish.unlocks} looks nuevos</dd></div>
        ) : (
          <>
            <div><dt>Usada</dt><dd>{piece.item!.uses === 1 ? "1 vez" : `${piece.item!.uses} veces`}</dd></div>
            <div><dt>Última vez</dt><dd>{relativeDay(piece.item!.lastWorn)}</dd></div>
          </>
        )}
      </dl>
      {wish && (
        <p className="lead">
          Aún no la tienes, pero el look ya funciona con ella: así sabes si vale la pena antes de comprarla.
          {wish.note ? ` ${wish.note}` : ""}
        </p>
      )}
      <div className="actions">
        <Link className="link" href={wish ? "/closet?vista=deseos" : "/closet"} onClick={closeSheet}>
          {wish ? "Ver mis deseos" : "Ver en el clóset"}
        </Link>
      </div>
    </>
  );
}

export function PlanSheet({ outfit, days, plans, onPick }: {
  outfit: Outfit;
  days: DayWx[];
  plans: Map<string, Outfit | undefined>;
  onPick: (day: string) => void;
}) {
  return (
    <>
      <p className="eyebrow">Planear este look</p>
      <h3>{outfit.title}</h3>
      <p className="lead">Elige el día. Si el clima no le queda, te aviso aquí.</p>
      <div className="pick">
        {days.slice(1).map((d) => {
          const current = plans.get(d.date);
          const warn = weatherWarning(outfit, d);
          const date = parseDay(d.date);
          return (
            <button key={d.date} onClick={() => onPick(d.date)}>
              <span className="th" aria-hidden="true">{current && <LookImage outfit={current} compact />}</span>
              <span className="pn">
                <b>{WEEKDAYS[date.getDay()]} {date.getDate()}</b>
                <span>
                  {d.hi}° · {d.lo}°{current ? ` · ${current.title}` : " · libre"}
                  {warn && <span className="warn"> · {warn}</span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
