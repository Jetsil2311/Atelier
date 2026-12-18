import type { KeyboardEvent } from "react";
import type { Category, Outfit, Piece } from "@/lib/types";
import { DRAW } from "./drawings";

export const SLOT_ORDER: Category[] = ["outer", "top", "dress", "bottom", "shoes", "bag", "accessory"];
const PAINT_ORDER: Category[] = ["outer", "dress", "top", "bottom", "bag", "shoes", "accessory"];

/** Las piezas del look en orden de lectura; su número es la posición + 1. */
export const orderedPieces = (o: Outfit): Piece[] =>
  SLOT_ORDER.flatMap((slot) => o.pieces.filter((p) => p.slot === slot));

const TRANS: Partial<Record<Category, string>> = {
  outer: "translate(2 14) scale(.8)",
  top: "translate(172 -2) scale(.82)",
  bottom: "translate(104 196) scale(.9)",
  shoes: "translate(14 226) scale(.9)",
  bag: "translate(250 216) scale(.85)",
  dress: "translate(130 30) scale(1.15)",
  accessory: "translate(-6 345) scale(.52)",
};
// Caja donde va la foto de estudio cuando existe (coordenadas del lienzo 360×470).
const PHOTO_BOX: Partial<Record<Category, [number, number, number, number]>> = {
  outer: [2, 14, 208, 190], top: [172, 0, 182, 178], bottom: [104, 196, 136, 272], shoes: [14, 226, 90, 104], bag: [250, 216, 102, 100],
  dress: [150, 20, 205, 360], accessory: [8, 340, 96, 124],
};
const HOT: Partial<Record<Category, [number, number]>> = {
  outer: [106, 118], top: [262, 88], bottom: [171, 330], shoes: [60, 276], bag: [302, 276], dress: [256, 190], accessory: [52, 404],
};

export const pieceName = (p: Piece) => p.item?.name ?? p.wish?.name ?? "";
export const pieceColor = (p: Piece) => p.item?.colorHex ?? p.wish?.colorHex ?? "#999999";
export const pieceFabric = (p: Piece) => p.item?.fabric ?? p.wish?.fabric ?? "cotton";

function Garment({ piece }: { piece: Piece }) {
  const box = PHOTO_BOX[piece.slot];
  const photo = piece.item?.photoUrl;
  if (photo && box) {
    return <image href={photo} x={box[0]} y={box[1]} width={box[2]} height={box[3]} preserveAspectRatio="xMidYMid meet" />;
  }
  const Draw = DRAW[piece.slot];
  if (!Draw) return null;
  return (
    <g transform={TRANS[piece.slot]}>
      <Draw c={pieceColor(piece)} k={pieceFabric(piece)} />
    </g>
  );
}

export function Flatlay({ outfit, onPiece, compact = false }: { outfit: Outfit; onPiece?: (slot: Category) => void; compact?: boolean }) {
  const bySlot = new Map(outfit.pieces.map((p) => [p.slot, p]));
  const key = (slot: Category) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPiece?.(slot); }
  };
  return (
    <svg viewBox="0 0 360 470" role="img" aria-label={outfit.title}>
      {PAINT_ORDER.map((slot) => {
        const p = bySlot.get(slot);
        if (!p) return null;
        return (
          <g key={slot} filter={compact ? undefined : "url(#drop)"} opacity={p.wish ? 0.58 : 1}>
            <Garment piece={p} />
          </g>
        );
      })}
      {onPiece &&
        orderedPieces(outfit).map((p, i) => {
          const slot = p.slot, h = HOT[slot];
          if (!h) return null;
          const n = i + 1;
          return (
            <g key={`h-${slot}`} className="hot" tabIndex={0} role="button" aria-label={`${n}. ${pieceName(p)}${p.wish ? " (deseo)" : ""}`}
              transform={`translate(${h[0]} ${h[1]})`} onClick={() => onPiece(slot)} onKeyDown={key(slot)}>
              <circle className="hit" r="24" />
              <circle className="dot" r="10.5" />
              <text>{n}</text>
            </g>
          );
        })}
      {onPiece && bySlot.get("bag")?.wish && (
        <text x="302" y="336" textAnchor="middle" className="wish-tag">deseo</text>
      )}
    </svg>
  );
}
