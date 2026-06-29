import { createRequire } from "module";
const require = createRequire(import.meta.url);
const pptxgen = require("pptxgenjs");
import React from "react";
import ReactDOMServer from "react-dom/server";
import sharp from "sharp";
import {
  FaShieldAlt, FaSearch, FaProjectDiagram, FaCompass,
  FaGlobe, FaFileCode, FaKey, FaSatelliteDish,
  FaCube, FaReact, FaTerminal, FaEye, FaDatabase, FaLayerGroup,
  FaGithub, FaBolt, FaUnlink, FaArrowRight, FaCheck,
} from "react-icons/fa";

/* ---------- palette ---------- */
const BG = "0B0A12", BG2 = "15131F", CODE = "0A0913", BORDER = "2A2740";
const PURPLE = "A855F7", PURPLE_D = "7C3AED", CYAN = "22D3EE", BITCOIN = "F7931A";
const GOLD = "FFD700", GREEN = "22C55E", FG = "F4F4F5", MUT = "A1A1AA", SUB = "6E6A82";
const SANS = "Arial", MONO = "Courier New";

/* ---------- icons (pre-rasterised to PNG) ---------- */
async function iconPng(Comp, color, size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(
    React.createElement(Comp, { color: "#" + color, size: String(size) }),
  );
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}
const ICONS = {};
async function loadIcons() {
  const spec = {
    shield: [FaShieldAlt, GREEN], search: [FaSearch, CYAN], graph: [FaProjectDiagram, PURPLE], compass: [FaCompass, BITCOIN],
    globe: [FaGlobe, CYAN], filecode: [FaFileCode, PURPLE], key: [FaKey, GOLD], dish: [FaSatelliteDish, GREEN],
    cube: [FaCube, PURPLE], react: [FaReact, CYAN], terminal: [FaTerminal, GREEN], eye: [FaEye, BITCOIN],
    database: [FaDatabase, GOLD], layer: [FaLayerGroup, MUT], github: [FaGithub, FG], bolt: [FaBolt, GOLD],
    unlink: [FaUnlink, SUB], arrow: [FaArrowRight, PURPLE], check: [FaCheck, GREEN],
  };
  for (const [k, [c, col]] of Object.entries(spec)) ICONS[k] = await iconPng(c, col);
}

/* ---------- helpers ---------- */
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.author = "nostr-schema";
pres.title = "nostr-schema";
const W = 13.33, H = 7.5, MX = 0.6;

const shadow = () => ({ type: "outer", color: "000000", blur: 9, offset: 3, angle: 90, opacity: 0.35 });

function slideBase(dark = BG) {
  const s = pres.addSlide();
  s.background = { color: dark };
  return s;
}

function footer(s, n) {
  s.addText("nostr-schema", { x: MX, y: H - 0.42, w: 4, h: 0.3, fontFace: MONO, fontSize: 9, color: SUB, align: "left", margin: 0 });
  s.addText(`${n} / 12`, { x: W - 1.6, y: H - 0.42, w: 1, h: 0.3, fontFace: MONO, fontSize: 9, color: SUB, align: "right", margin: 0 });
}

function header(s, eyebrow, title) {
  s.addText(eyebrow.toUpperCase(), { x: MX, y: 0.52, w: 11, h: 0.3, fontFace: MONO, fontSize: 12, color: PURPLE, bold: true, charSpacing: 2, margin: 0 });
  s.addText(title, { x: MX, y: 0.84, w: 12.1, h: 0.85, fontFace: SANS, fontSize: 32, bold: true, color: FG, margin: 0 });
}

// rounded card with accent dot + optional kind badge + mono field rows
function card(s, o) {
  const { x, y, w, h, accent = PURPLE, label, kind, fields = [], titleSize = 14, dim = false } = o;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: BG2 }, line: { color: dim ? BORDER : accent, width: dim ? 1 : 1.25 }, shadow: shadow() });
  s.addShape(pres.shapes.OVAL, { x: x + 0.16, y: y + 0.18, w: 0.12, h: 0.12, fill: { color: accent } });
  s.addText(label, { x: x + 0.36, y: y + 0.08, w: w - (kind ? 1.5 : 0.5), h: 0.34, fontFace: SANS, fontSize: titleSize, bold: true, color: FG, valign: "middle", margin: 0 });
  if (kind) s.addText(kind, { x: x + w - 1.35, y: y + 0.12, w: 1.2, h: 0.26, fontFace: MONO, fontSize: 9.5, color: accent, align: "right", valign: "middle", margin: 0 });
  if (fields.length) {
    const runs = fields.flatMap((f, i) => {
      const last = i === fields.length - 1;
      return [
        { text: f.name, options: { color: f.ref ? CYAN : FG } },
        { text: "  " + f.type, options: { color: SUB, breakLine: !last } },
      ];
    });
    s.addText(runs, { x: x + 0.34, y: y + 0.5, w: w - 0.6, h: h - 0.62, fontFace: MONO, fontSize: 10.5, color: FG, valign: "top", lineSpacingMultiple: 1.15, margin: 0 });
  }
}

function codeBlock(s, o) {
  const { x, y, w, h, runs, size = 11 } = o;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.06, fill: { color: CODE }, line: { color: BORDER, width: 1 }, shadow: shadow() });
  s.addText(runs, { x: x + 0.22, y: y + 0.16, w: w - 0.42, h: h - 0.32, fontFace: MONO, fontSize: size, color: FG, valign: "top", lineSpacingMultiple: 1.18, margin: 0 });
}

function arrow(s, x1, y1, x2, y2, color = PURPLE, dash) {
  s.addShape(pres.shapes.LINE, { x: x1, y: y1, w: x2 - x1, h: y2 - y1, line: { color, width: 2, endArrowType: "triangle", dashType: dash || "solid" } });
}

function chip(s, x, y, text, color = PURPLE, w = 1.6) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.42, rectRadius: 0.21, fill: { color: BG2 }, line: { color, width: 1 } });
  s.addText(text, { x, y, w, h: 0.42, fontFace: MONO, fontSize: 11, color, align: "center", valign: "middle", margin: 0 });
}

function iconCircle(s, x, y, d, color, iconKey, iconScale = 0.55) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: BG2 }, line: { color, width: 1.25 }, shadow: shadow() });
  const id = d * iconScale, off = (d - id) / 2;
  s.addImage({ data: ICONS[iconKey], x: x + off, y: y + off, w: id, h: id });
}

/* tiny code-run builders */
const k = (t) => ({ text: t, options: { color: PURPLE } });
const str = (t) => ({ text: t, options: { color: GOLD } });
const num = (t) => ({ text: t, options: { color: CYAN } });
const p = (t, br = false) => ({ text: t, options: { color: MUT, breakLine: br } });
const w = (t, br = false) => ({ text: t, options: { color: FG, breakLine: br } });

/* =====================================================================
   SLIDE 1 — cover
===================================================================== */
function s1() {
  const s = slideBase();
  // soft node-card motif, right side
  const motif = [
    { x: 9.7, y: 1.1, acc: PURPLE, l: "profile", kd: "kind:0" },
    { x: 11.0, y: 2.5, acc: CYAN, l: "badge-def", kd: "30009" },
    { x: 9.3, y: 3.9, acc: BITCOIN, l: "award", kd: "kind:8" },
    { x: 11.1, y: 5.0, acc: GREEN, l: "rsvp", kd: "31925" },
  ];
  arrow(s, 10.5, 1.5, 9.9, 4.1, "3A3556"); arrow(s, 10.4, 4.2, 11.4, 2.9, "3A3556"); arrow(s, 10.0, 4.3, 11.3, 5.2, "3A3556");
  motif.forEach((m) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: m.x, y: m.y, w: 1.9, h: 0.8, rectRadius: 0.08, fill: { color: BG2 }, line: { color: m.acc, width: 1.25 }, shadow: shadow() });
    s.addShape(pres.shapes.OVAL, { x: m.x + 0.16, y: m.y + 0.18, w: 0.12, h: 0.12, fill: { color: m.acc } });
    s.addText(m.l, { x: m.x + 0.34, y: m.y + 0.08, w: 1.4, h: 0.3, fontFace: SANS, fontSize: 12, bold: true, color: FG, margin: 0 });
    s.addText(m.kd, { x: m.x + 0.34, y: m.y + 0.42, w: 1.4, h: 0.26, fontFace: MONO, fontSize: 9.5, color: m.acc, margin: 0 });
  });

  s.addText("NOSTR SCHEMA", { x: MX, y: 2.4, w: 8.6, h: 0.4, fontFace: MONO, fontSize: 14, color: PURPLE, bold: true, charSpacing: 4, margin: 0 });
  s.addText("Esquema, relaciones y\nexplorer para Nostr", { x: MX, y: 2.85, w: 8.7, h: 1.9, fontFace: SANS, fontSize: 46, bold: true, color: FG, lineSpacingMultiple: 1.02, margin: 0 });
  s.addText([
    { text: "Declarás los tipos de evento, sus campos y cómo se ", options: { color: MUT } },
    { text: "relacionan", options: { color: PURPLE, bold: true } },
    { text: " — y obtenés validación, descubrimiento, recorrido y un explorer.", options: { color: MUT } },
  ], { x: MX, y: 4.9, w: 8.4, h: 1, fontFace: SANS, fontSize: 16, lineSpacingMultiple: 1.25, margin: 0 });
  iconCircle(s, MX, 6.05, 0.5, PURPLE, "bolt", 0.5);
  s.addText("Como Prisma, pero para el protocolo Nostr", { x: MX + 0.7, y: 6.05, w: 7.5, h: 0.5, fontFace: SANS, fontSize: 14, italic: true, color: FG, valign: "middle", margin: 0 });
  footer(s, 1);
}

/* =====================================================================
   SLIDE 2 — the problem
===================================================================== */
function s2() {
  const s = slideBase();
  header(s, "El problema", "Nostr define la forma de los eventos,\nno cómo se relacionan");
  const kinds = [
    { t: "kind 0\nprofile", c: PURPLE }, { t: "kind 1\nnote", c: CYAN },
    { t: "kind 8\naward", c: BITCOIN }, { t: "30009\nbadge", c: GREEN },
    { t: "30023\narticle", c: GOLD }, { t: "30078\napp-data", c: PURPLE },
  ];
  kinds.forEach((kd, i) => {
    const x = MX + (i % 3) * 2.4, y = 2.55 + Math.floor(i / 3) * 1.5;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 2.0, h: 1.1, rectRadius: 0.1, fill: { color: BG2 }, line: { color: BORDER, width: 1 }, shadow: shadow() });
    s.addShape(pres.shapes.OVAL, { x: x + 0.78, y: y + 0.16, w: 0.18, h: 0.18, fill: { color: kd.c } });
    s.addText(kd.t, { x, y: y + 0.42, w: 2.0, h: 0.6, fontFace: MONO, fontSize: 12, color: FG, align: "center", margin: 0 });
  });
  // disconnected note
  iconCircle(s, 8.0, 2.7, 0.6, SUB, "unlink", 0.5);
  s.addText("Sin relaciones estándar", { x: 8.8, y: 2.7, w: 4.2, h: 0.6, fontFace: SANS, fontSize: 18, bold: true, color: FG, valign: "middle", margin: 0 });
  s.addText([
    p("· Cada app ", false), w("hardcodea", false), p(" cómo un evento referencia a otro.", true),
    p("· Hay validación de ", false), w("forma", false), p(" (JSON Schema)…", true),
    p("· …pero ", false), { text: "nada para las relaciones", options: { color: PURPLE, bold: true } }, p(" ni para descubrir/recorrer.", true),
  ], { x: 8.0, y: 3.6, w: 4.9, h: 2.6, fontFace: SANS, fontSize: 15, color: MUT, lineSpacingMultiple: 1.5, margin: 0 });
  footer(s, 2);
}

/* =====================================================================
   SLIDE 3 — the solution
===================================================================== */
function s3() {
  const s = slideBase();
  header(s, "La solución", "Un esquema declarativo → cuatro capacidades");
  // center schema node
  const cx = 6.06, cy = 2.5;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx, y: cy, w: 1.9, h: 1.0, rectRadius: 0.1, fill: { color: BG2 }, line: { color: PURPLE, width: 1.5 }, shadow: shadow() });
  s.addText("schema", { x: cx, y: cy + 0.12, w: 1.9, h: 0.4, fontFace: SANS, fontSize: 16, bold: true, color: FG, align: "center", margin: 0 });
  s.addText("entidades · campos\nrelaciones", { x: cx, y: cy + 0.5, w: 1.9, h: 0.45, fontFace: MONO, fontSize: 9, color: MUT, align: "center", margin: 0 });

  const caps = [
    { x: 0.9, ic: "shield", c: GREEN, t: "Validar", d: "forma + tags\nrequeridos" },
    { x: 4.0, ic: "search", c: CYAN, t: "Descubrir", d: "listar instancias\ncon un filtro" },
    { x: 7.1, ic: "graph", c: PURPLE, t: "Recorrer", d: "seguir relaciones\nentre eventos" },
    { x: 10.2, ic: "compass", c: BITCOIN, t: "Explorar", d: "UI auto-generada\ndel grafo" },
  ];
  caps.forEach((cp) => {
    const y = 4.7;
    iconCircle(s, cp.x + 0.85, y, 0.72, cp.c, cp.ic, 0.5);
    s.addText(cp.t, { x: cp.x, y: y + 0.82, w: 2.4, h: 0.35, fontFace: SANS, fontSize: 16, bold: true, color: FG, align: "center", margin: 0 });
    s.addText(cp.d, { x: cp.x, y: y + 1.18, w: 2.4, h: 0.6, fontFace: SANS, fontSize: 12, color: MUT, align: "center", margin: 0 });
    arrow(s, cp.x + 1.2, 3.55, cp.x + 1.2, y - 0.05, "3A3556");
  });
  footer(s, 3);
}

/* =====================================================================
   SLIDE 4 — entity anatomy
===================================================================== */
function s4() {
  const s = slideBase();
  header(s, "Anatomía de una entidad", "Un archivo JSON describe un tipo de evento");
  codeBlock(s, {
    x: MX, y: 1.95, w: 7.25, h: 4.7, size: 10.5, runs: [
      p("{", true),
      p("  ", false), str('"name"'), p(": ", false), str('"badge-award"'), p(",  ", false), str('"kind"'), p(": ", false), num("8"), p(",", true),
      p("  ", false), str('"identity"'), p(": ", false), str('"regular"'), p(",", true),
      p("  ", false), str('"select"'), p(": { ", false), str('"kinds"'), p(": [", false), num("8"), p("] },", true),
      p("  ", false), str('"fields"'), p(": [ ", false), w("name", false), p(", ", false), w("status", false), p(", … ],", true),
      p("  ", false), str('"relations"'), p(": [", true),
      p("    { ", false), str('"name"'), p(": ", false), str('"definition"'), p(",", true),
      p("      ", false), str('"target"'), p(": ", false), str('"nip58/badge-definition"'), p(",", true),
      p("      ", false), str('"edge"'), p(": { ", false), str('"dir"'), p(":", false), str('"out"'), p(", ", false), str('"via"'), p(":", false), str('"tag:a"'), p(", ", false), str('"match"'), p(":", false), str('"coordinate"'), p(" } },", true),
      p("    { ", false), str('"name"'), p(": ", false), str('"recipients"'), p(", ", false), str('"target"'), p(":", false), str('"nip01/profile"'), p(",", true),
      p("      ", false), str('"edge"'), p(": { ", false), str('"dir"'), p(":", false), str('"out"'), p(", ", false), str('"via"'), p(":", false), str('"tag:p"'), p(", ", false), str('"match"'), p(":", false), str('"pubkey"'), p(" } }", true),
      p("  ]", true), p("}", false),
    ],
  });
  // right: annotations
  const ann = [
    { c: PURPLE, t: "identity", d: "regular · replaceable · addressable" },
    { c: CYAN, t: "select", d: "filtro para listar instancias" },
    { c: GOLD, t: "fields", d: "valor en content, tag o el evento" },
    { c: GREEN, t: "relations.edge", d: "cómo llegar al evento relacionado" },
  ];
  ann.forEach((a, i) => {
    const y = 2.1 + i * 1.15;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.0, y, w: 4.85, h: 0.95, rectRadius: 0.08, fill: { color: BG2 }, line: { color: BORDER, width: 1 }, shadow: shadow() });
    s.addShape(pres.shapes.OVAL, { x: 8.2, y: y + 0.34, w: 0.16, h: 0.16, fill: { color: a.c } });
    s.addText(a.t, { x: 8.48, y: y + 0.14, w: 4.2, h: 0.34, fontFace: MONO, fontSize: 13, bold: true, color: a.c, margin: 0 });
    s.addText(a.d, { x: 8.48, y: y + 0.46, w: 4.2, h: 0.4, fontFace: SANS, fontSize: 12.5, color: MUT, margin: 0 });
  });
  footer(s, 4);
}

/* =====================================================================
   SLIDE 5 — edges (the new layer)
===================================================================== */
function s5() {
  const s = slideBase();
  header(s, "La capa nueva: relaciones", "Cuatro tipos de arista (edge)");
  const rows = [
    { y: 2.05, dir: "out", c: PURPLE, d: "el evento lleva la referencia (tag o content)", a: "A → B" },
    { y: 3.2, dir: "in", c: CYAN, d: "otros eventos apuntan a éste (lookup inverso)", a: "A ← B" },
    { y: 4.35, dir: "self", c: GOLD, d: "el evento es la referencia (su pubkey / id)", a: "A •" },
    { y: 5.5, dir: "embed", c: GREEN, d: "la referencia vive dentro del content JSON", a: "A ◇ B" },
  ];
  rows.forEach((r) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: MX, y: r.y, w: 8.7, h: 0.95, rectRadius: 0.08, fill: { color: BG2 }, line: { color: BORDER, width: 1 }, shadow: shadow() });
    chip(s, MX + 0.2, r.y + 0.26, r.dir, r.c, 1.4);
    s.addText(r.d, { x: MX + 1.85, y: r.y, w: 6.7, h: 0.95, fontFace: SANS, fontSize: 15.5, color: FG, valign: "middle", margin: 0 });
  });
  // right: via / match legend
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.65, y: 2.05, w: 3.1, h: 4.4, rectRadius: 0.08, fill: { color: BG2 }, line: { color: PURPLE, width: 1.25 }, shadow: shadow() });
  s.addText("edge = recipe", { x: 9.85, y: 2.25, w: 2.7, h: 0.35, fontFace: SANS, fontSize: 15, bold: true, color: FG, margin: 0 });
  s.addText([
    k("dir"), p("  out·in·self·embed", true),
    k("via"), p("  pubkey · tag:x", true),
    p("       · content.path", true),
    k("match"), p("  coordinate", true),
    p("        · id · pubkey", true),
  ], { x: 9.85, y: 2.75, w: 2.75, h: 2.0, fontFace: MONO, fontSize: 12, color: MUT, lineSpacingMultiple: 1.3, margin: 0 });
  s.addText("Legible por máquina →\nse traduce a un filtro de relay.", { x: 9.85, y: 5.25, w: 2.75, h: 1.0, fontFace: SANS, fontSize: 12.5, italic: true, color: PURPLE, lineSpacingMultiple: 1.2, margin: 0 });
  footer(s, 5);
}

/* =====================================================================
   SLIDE 6 — edgeToFilter
===================================================================== */
function s6() {
  const s = slideBase();
  header(s, "Recorrido: edgeToFilter()", "Evento + relación → filtro de relay");
  // event card
  card(s, { x: MX, y: 2.3, w: 3.5, h: 2.2, accent: BITCOIN, label: "badge-award", kind: "kind:8", fields: [
    { name: 'tags', type: '' },
    { name: '["a",', type: '"30009:pk:bravery"]', ref: true },
    { name: '["p",', type: '"alice"]', ref: true },
  ] });
  // relation chip middle
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.0, y: 2.95, w: 3.3, h: 0.95, rectRadius: 0.1, fill: { color: BG2 }, line: { color: PURPLE, width: 1.25 }, shadow: shadow() });
  s.addText("relation: definition", { x: 5.0, y: 3.08, w: 3.3, h: 0.34, fontFace: SANS, fontSize: 14, bold: true, color: FG, align: "center", margin: 0 });
  s.addText("out · tag:a · coordinate", { x: 5.0, y: 3.45, w: 3.3, h: 0.3, fontFace: MONO, fontSize: 11, color: PURPLE, align: "center", margin: 0 });
  // filter result
  codeBlock(s, { x: 8.85, y: 2.55, w: 3.9, h: 1.75, size: 12, runs: [
    p("{", true),
    p("  ", false), k("kinds"), p(": [", false), num("30009"), p("],", true),
    p("  ", false), k("authors"), p(": [", false), str('"pk"'), p("],", true),
    p("  ", false), k('"#d"'), p(": [", false), str('"bravery"'), p("]", true),
    p("}", false),
  ] });
  arrow(s, 4.15, 3.4, 4.95, 3.4); arrow(s, 8.35, 3.4, 8.8, 3.4);
  s.addText("la coordenada del tag a (kind:pubkey:d) se parsea y se arma el filtro exacto", { x: MX, y: 5.0, w: 8.0, h: 0.6, fontFace: SANS, fontSize: 14, italic: true, color: MUT, margin: 0 });
  // mini api line
  codeBlock(s, { x: MX, y: 5.75, w: 12.1, h: 0.85, size: 12.5, runs: [
    k("edgeToFilter"), p("(registry, awardEntity, definitionRelation, awardEvent)  ", false), p("→  ", false), { text: "[ filter ]", options: { color: GREEN } },
  ] });
  footer(s, 6);
}

/* =====================================================================
   SLIDE 7 — protocol graph
===================================================================== */
function s7() {
  const s = slideBase();
  header(s, "El grafo del protocolo", "Las entidades se conectan entre NIPs");
  const nodes = {
    profile: { x: 5.6, y: 1.95, c: CYAN, l: "profile", k: "kind:0" },
    contacts: { x: 1.0, y: 1.95, c: CYAN, l: "contacts", k: "kind:3" },
    award: { x: 9.4, y: 2.0, c: BITCOIN, l: "badge-award", k: "kind:8" },
    def: { x: 11.4, y: 3.55, c: PURPLE, l: "badge-def", k: "30009" },
    relays: { x: 1.0, y: 3.7, c: MUT, l: "relay-list", k: "10002" },
    nwcReq: { x: 5.4, y: 5.4, c: BITCOIN, l: "nwc-request", k: "23194" },
    nwcRes: { x: 8.6, y: 5.5, c: GREEN, l: "nwc-response", k: "23195" },
    cal: { x: 2.7, y: 5.5, c: PURPLE, l: "calendar", k: "31924" },
    rsvp: { x: 5.5, y: 3.5, c: GREEN, l: "rsvp", k: "31925" },
  };
  // edges first
  const E = [["award", "def"], ["award", "profile"], ["contacts", "profile"], ["relays", "profile"], ["nwcRes", "nwcReq"], ["rsvp", "profile"], ["cal", "rsvp"], ["nwcReq", "profile"]];
  const cx = (n) => nodes[n].x + 0.95, cy = (n) => nodes[n].y + 0.4;
  E.forEach(([a, b]) => s.addShape(pres.shapes.LINE, { x: cx(a), y: cy(a), w: cx(b) - cx(a), h: cy(b) - cy(a), line: { color: "443F66", width: 1.5, dashType: "dash" } }));
  Object.values(nodes).forEach((n) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: n.x, y: n.y, w: 1.9, h: 0.8, rectRadius: 0.08, fill: { color: BG2 }, line: { color: n.c, width: 1.25 }, shadow: shadow() });
    s.addShape(pres.shapes.OVAL, { x: n.x + 0.16, y: n.y + 0.18, w: 0.11, h: 0.11, fill: { color: n.c } });
    s.addText(n.l, { x: n.x + 0.32, y: n.y + 0.08, w: 1.5, h: 0.3, fontFace: SANS, fontSize: 11.5, bold: true, color: FG, margin: 0 });
    s.addText(n.k, { x: n.x + 0.32, y: n.y + 0.43, w: 1.5, h: 0.25, fontFace: MONO, fontSize: 9, color: n.c, margin: 0 });
  });
  s.addText("· · · ·  aristas = relaciones declaradas (a / p / e tags, coordenadas)", { x: MX, y: 6.55, w: 9, h: 0.3, fontFace: MONO, fontSize: 11, color: SUB, margin: 0 });
  footer(s, 7);
}

/* =====================================================================
   SLIDE 8 — catalog
===================================================================== */
function s8() {
  const s = slideBase();
  header(s, "El catálogo", "Cobertura inicial, lista para crecer");
  // big stats
  s.addText("23", { x: MX, y: 2.2, w: 2.6, h: 1.3, fontFace: SANS, fontSize: 84, bold: true, color: PURPLE, margin: 0 });
  s.addText("entidades", { x: MX + 0.05, y: 3.45, w: 2.6, h: 0.4, fontFace: SANS, fontSize: 16, color: MUT, margin: 0 });
  s.addText("10", { x: MX, y: 4.2, w: 2.6, h: 1.3, fontFace: SANS, fontSize: 84, bold: true, color: CYAN, margin: 0 });
  s.addText("NIPs", { x: MX + 0.05, y: 5.45, w: 2.6, h: 0.4, fontFace: SANS, fontSize: 16, color: MUT, margin: 0 });
  // NIP grid
  const nips = [
    ["NIP-01", "profile · note", PURPLE], ["NIP-02", "contacts", CYAN],
    ["NIP-58", "badges (×4)", BITCOIN], ["NIP-47", "NWC (×4)", GREEN],
    ["NIP-65", "relay list", GOLD], ["NIP-23", "long-form", PURPLE],
    ["NIP-51", "lists (×3)", CYAN], ["NIP-78", "app data", BITCOIN],
    ["NIP-89", "handlers (×2)", GREEN], ["NIP-52", "calendar (×4)", GOLD],
  ];
  nips.forEach((nv, i) => {
    const x = 3.9 + (i % 3) * 3.05, y = 2.15 + Math.floor(i / 3) * 1.12;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 2.85, h: 0.95, rectRadius: 0.08, fill: { color: BG2 }, line: { color: BORDER, width: 1 }, shadow: shadow() });
    s.addShape(pres.shapes.OVAL, { x: x + 0.22, y: y + 0.38, w: 0.18, h: 0.18, fill: { color: nv[2] } });
    s.addText(nv[0], { x: x + 0.55, y: y + 0.14, w: 2.1, h: 0.34, fontFace: SANS, fontSize: 15, bold: true, color: FG, margin: 0 });
    s.addText(nv[1], { x: x + 0.55, y: y + 0.5, w: 2.2, h: 0.3, fontFace: MONO, fontSize: 11, color: nv[2], margin: 0 });
  });
  footer(s, 8);
}

/* =====================================================================
   SLIDE 9 — on-Nostr + domain
===================================================================== */
function s9() {
  const s = slideBase();
  header(s, "Publicado en Nostr, por dominio", "El esquema vive en un evento, descubrible desde el dominio");
  // schema event card
  card(s, { x: MX, y: 2.2, w: 4.4, h: 2.5, accent: PURPLE, label: "schema event", kind: "30700", fields: [
    { name: '["d",', type: '"lacrypta.ar"]', ref: true },
    { name: '["t",', type: '"nostr-schema"]', ref: true },
    { name: 'content', type: '{ entities[] }' },
  ] });
  s.addText("addressable · firmado por el publisher", { x: MX, y: 4.85, w: 4.4, h: 0.4, fontFace: SANS, fontSize: 12.5, italic: true, color: MUT, margin: 0 });

  // discovery flow
  const flow = [
    { ic: "globe", c: CYAN, t: "dominio", d: "lacrypta.ar" },
    { ic: "filecode", c: PURPLE, t: ".well-known", d: "nostr-schema.json" },
    { ic: "key", c: GOLD, t: "pubkey + relays", d: "trust anchor" },
    { ic: "dish", c: GREEN, t: "schema event", d: "kind 30700" },
  ];
  const fx = 5.7;
  flow.forEach((f, i) => {
    const y = 2.2 + i * 1.18;
    iconCircle(s, fx, y, 0.7, f.c, f.ic, 0.5);
    s.addText(f.t, { x: fx + 0.95, y: y + 0.04, w: 4.4, h: 0.35, fontFace: SANS, fontSize: 16, bold: true, color: FG, margin: 0 });
    s.addText(f.d, { x: fx + 0.95, y: y + 0.4, w: 4.4, h: 0.3, fontFace: MONO, fontSize: 11.5, color: f.c, margin: 0 });
    if (i < flow.length - 1) arrow(s, fx + 0.35, y + 0.72, fx + 0.35, y + 1.18, "443F66");
  });
  chip(s, fx + 5.6, 2.2, "planned", GOLD, 1.4);
  footer(s, 9);
}

/* =====================================================================
   SLIDE 10 — monorepo
===================================================================== */
function s10() {
  const s = slideBase();
  header(s, "El monorepo", "Spec, datos, SDK y UI — separados y componibles");
  const boxes = [
    { x: MX, y: 2.2, w: 3.7, h: 1.5, ic: "cube", c: PURPLE, t: "@nostr-schema/core", d: "registry · validación\nedgeToFilter · eventos" },
    { x: 4.7, y: 2.2, w: 3.7, h: 1.5, ic: "react", c: CYAN, t: "@nostr-schema/react", d: "<NostrSchemaExplorer/>\nUML + browser" },
    { x: 8.7, y: 2.2, w: 4.0, h: 1.5, ic: "terminal", c: GREEN, t: "@nostr-schema/cli", d: "list · kinds · show\nvalidate" },
    { x: MX, y: 4.1, w: 3.7, h: 1.5, ic: "database", c: GOLD, t: "schemas/", d: "23 entidades JSON\n(el catálogo)" },
    { x: 4.7, y: 4.1, w: 3.7, h: 1.5, ic: "filecode", c: PURPLE, t: "spec/", d: "meta-schema + SPEC\n+ borrador de NIP" },
    { x: 8.7, y: 4.1, w: 4.0, h: 1.5, ic: "eye", c: BITCOIN, t: "apps/explorer", d: "demo que usa\n@nostr-schema/react" },
  ];
  boxes.forEach((b) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: b.x, y: b.y, w: b.w, h: b.h, rectRadius: 0.08, fill: { color: BG2 }, line: { color: b.c, width: 1.25 }, shadow: shadow() });
    iconCircle(s, b.x + 0.22, b.y + 0.22, 0.62, b.c, b.ic, 0.5);
    s.addText(b.t, { x: b.x + 0.95, y: b.y + 0.26, w: b.w - 1.1, h: 0.4, fontFace: MONO, fontSize: 13.5, bold: true, color: FG, margin: 0 });
    s.addText(b.d, { x: b.x + 0.26, y: b.y + 0.92, w: b.w - 0.5, h: 0.5, fontFace: SANS, fontSize: 12.5, color: MUT, margin: 0 });
  });
  s.addText("react, cli y explorer dependen de core · explorer consume el paquete react", { x: MX, y: 5.95, w: 12, h: 0.4, fontFace: SANS, fontSize: 13.5, italic: true, color: SUB, margin: 0 });
  footer(s, 10);
}

/* =====================================================================
   SLIDE 11 — react usage
===================================================================== */
function s11() {
  const s = slideBase();
  header(s, "Embebé el explorer", "Un componente React, sin configurar nada");
  codeBlock(s, { x: MX, y: 2.2, w: 6.1, h: 2.5, size: 12.5, runs: [
    k("import"), w(" { NostrSchemaExplorer } "), k("from"), str(' "@nostr-schema/react"'), p(";", true),
    k("import"), str(' "@nostr-schema/react/styles.css"'), p(";", true),
    p("", true),
    p("<", false), { text: "NostrSchemaExplorer", options: { color: CYAN } }, p(" ", false), { text: "relay", options: { color: PURPLE } }, p("=", false), str('"wss://relay.damus.io"'), p(" />", false),
  ] });
  s.addText([
    { text: "catálogo incluido por defecto", options: { color: FG, breakLine: true } },
    { text: "pasá ", options: { color: MUT } }, { text: "entities", options: { color: CYAN } }, { text: " para tu propio schema", options: { color: MUT, breakLine: true } },
    { text: "estilos compilados que se importan una vez", options: { color: MUT } },
  ], { x: MX, y: 4.95, w: 6.1, h: 1.4, fontFace: SANS, fontSize: 14, lineSpacingMultiple: 1.4, margin: 0 });

  // mock of the explorer (UML + table)
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.1, y: 2.2, w: 5.7, h: 4.2, rectRadius: 0.1, fill: { color: "0E0C18" }, line: { color: BORDER, width: 1 }, shadow: shadow() });
  // mini nodes
  const mn = [{ x: 7.5, y: 2.6, c: PURPLE }, { x: 9.0, y: 3.4, c: CYAN }, { x: 7.7, y: 4.2, c: BITCOIN }];
  arrow(s, 8.45, 3.0, 9.0, 3.6, "443F66"); arrow(s, 8.3, 4.4, 9.0, 3.8, "443F66");
  mn.forEach((m) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: m.x, y: m.y, w: 1.4, h: 0.62, rectRadius: 0.06, fill: { color: BG2 }, line: { color: m.c, width: 1 } });
    s.addShape(pres.shapes.OVAL, { x: m.x + 0.12, y: m.y + 0.13, w: 0.1, h: 0.1, fill: { color: m.c } });
    s.addShape(pres.shapes.LINE, { x: m.x + 0.3, y: m.y + 0.42, w: 0.8, h: 0, line: { color: "3A3556", width: 2 } });
  });
  // mini table
  s.addShape(pres.shapes.RECTANGLE, { x: 10.7, y: 2.6, w: 1.85, h: 3.5, fill: { color: BG2 }, line: { color: BORDER, width: 1 } });
  for (let i = 0; i < 7; i++) s.addShape(pres.shapes.LINE, { x: 10.85, y: 3.0 + i * 0.42, w: 1.55, h: 0, line: { color: "2A2740", width: 1 } });
  s.addText("UML draggable + browser de eventos en vivo", { x: 7.1, y: 6.5, w: 5.7, h: 0.3, fontFace: MONO, fontSize: 10.5, color: SUB, align: "center", margin: 0 });
  footer(s, 11);
}

/* =====================================================================
   SLIDE 12 — closing
===================================================================== */
function s12() {
  const s = slideBase();
  s.addText("NOSTR SCHEMA", { x: MX, y: 1.5, w: 9, h: 0.4, fontFace: MONO, fontSize: 13, color: PURPLE, bold: true, charSpacing: 4, margin: 0 });
  s.addText("Esquemas que recorren y exploran Nostr", { x: MX, y: 1.95, w: 11, h: 1.0, fontFace: SANS, fontSize: 34, bold: true, color: FG, margin: 0 });
  iconCircle(s, MX, 3.3, 0.55, FG, "github", 0.5);
  s.addText("github.com/agustinkassis/nostr-schema", { x: MX + 0.75, y: 3.3, w: 9, h: 0.55, fontFace: MONO, fontSize: 17, color: CYAN, valign: "middle", margin: 0 });
  // status stats
  const st = [["MIT", "licencia", PURPLE], ["23", "entidades", CYAN], ["10", "NIPs", BITCOIN], ["15", "tests ✓", GREEN]];
  st.forEach((v, i) => {
    const x = MX + i * 3.05;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 4.3, w: 2.7, h: 1.1, rectRadius: 0.1, fill: { color: BG2 }, line: { color: v[2], width: 1.25 }, shadow: shadow() });
    s.addText(v[0], { x, y: 4.45, w: 2.7, h: 0.55, fontFace: SANS, fontSize: 28, bold: true, color: v[2], align: "center", margin: 0 });
    s.addText(v[1], { x, y: 5.02, w: 2.7, h: 0.3, fontFace: SANS, fontSize: 13, color: MUT, align: "center", margin: 0 });
  });
  s.addText([
    { text: "Próximo  ", options: { color: PURPLE, bold: true } },
    { text: "publicar en npm  ·  resolver de dominio (.well-known)  ·  más NIPs", options: { color: MUT } },
  ], { x: MX, y: 5.95, w: 12, h: 0.5, fontFace: SANS, fontSize: 15, valign: "middle", margin: 0 });
  footer(s, 12);
}

/* ---------- build ---------- */
await loadIcons();
[s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12].forEach((fn) => fn());
await pres.writeFile({ fileName: "nostr-schema.pptx" });
console.log("wrote nostr-schema.pptx");
