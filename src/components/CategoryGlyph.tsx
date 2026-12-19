// Ilustrações em traço fino para categorias sem foto. Escolhidas pelo nome/slug da categoria.
const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const G: Record<string, React.ReactNode> = {
  case: <g {...s}><rect x="17" y="6" width="30" height="52" rx="7" /><rect x="21" y="10" width="11" height="11" rx="3.5" /><circle cx="25" cy="14" r="1.6" /><circle cx="28.5" cy="17.5" r="1.6" /></g>,
  film: <g {...s}><rect x="17" y="6" width="30" height="52" rx="7" /><path d="M23 14 41 50M30 12l14 28" opacity=".55" /><rect x="14" y="3" width="30" height="52" rx="7" strokeDasharray="2 3" opacity=".6" /></g>,
  charger: <g {...s}><rect x="18" y="18" width="28" height="28" rx="6" /><path d="M27 18V9M37 18V9" /><path d="M33 26l-4 7h6l-4 7" /></g>,
  cable: <g {...s}><path d="M14 52c10 0 10-14 18-14s8-14 18-14" /><rect x="8" y="48" width="8" height="10" rx="2" /><rect x="48" y="16" width="8" height="10" rx="2" /><path d="M12 58v3M52 13v3" /></g>,
  adapter: <g {...s}><rect x="12" y="24" width="18" height="16" rx="4" /><rect x="34" y="26" width="18" height="12" rx="3" /><path d="M30 32h4M52 30h4M52 34h4" /></g>,
  power: <g {...s}><rect x="16" y="10" width="32" height="44" rx="8" /><path d="M24 46h4M30 46h4M36 46h4" /><path d="M33 20l-4 8h6l-4 8" /></g>,
  laptop: <g {...s}><rect x="14" y="14" width="36" height="25" rx="3" /><path d="M8 45h48l-3 4H11l-3-4Z" /></g>,
  tablet: <g {...s}><rect x="12" y="8" width="40" height="50" rx="5" /><circle cx="32" cy="53" r="1.2" /></g>,
  audio: <g {...s}><path d="M16 38v-6a16 16 0 0 1 32 0v6" /><rect x="12" y="36" width="9" height="16" rx="4" /><rect x="43" y="36" width="9" height="16" rx="4" /></g>,
  watch: <g {...s}><rect x="19" y="18" width="26" height="28" rx="7" /><path d="M24 18l2-10h12l2 10M24 46l2 10h12l2-10" /><path d="M32 26v6l4 3" /></g>,
  stand: <g {...s}><rect x="22" y="8" width="20" height="34" rx="4" /><path d="M32 42v8M20 56h24M24 50h16" /></g>,
  car: <g {...s}><path d="M12 40l4-12a4 4 0 0 1 4-3h24a4 4 0 0 1 4 3l4 12v8H12v-8Z" /><circle cx="20" cy="48" r="3" /><circle cx="44" cy="48" r="3" /><path d="M14 36h36" /></g>,
  screen: <g {...s}><rect x="17" y="6" width="30" height="52" rx="7" /><rect x="20" y="10" width="24" height="44" rx="4" opacity=".55" /><path d="M28 9h8" /></g>,
  battery: <g {...s}><rect x="18" y="10" width="28" height="46" rx="4" /><path d="M27 10V6h10v4" /><path d="M33 24l-4 8h6l-4 8" /></g>,
  connector: <g {...s}><rect x="20" y="18" width="24" height="12" rx="6" /><path d="M24 24h16M32 30v10M26 40h12v14H26z" /></g>,
  flex: <g {...s}><path d="M10 20h14c6 0 6 24 12 24h18" /><path d="M10 26h12c6 0 6 24 12 24h20" /><rect x="6" y="16" width="6" height="14" rx="1.5" /><rect x="52" y="40" width="6" height="14" rx="1.5" /></g>,
  camera: <g {...s}><rect x="14" y="14" width="36" height="36" rx="9" /><circle cx="26" cy="26" r="6" /><circle cx="38" cy="38" r="6" /><circle cx="40" cy="22" r="1.6" /></g>,
  back: <g {...s}><rect x="17" y="6" width="30" height="52" rx="7" /><rect x="21" y="10" width="12" height="12" rx="3.5" /><circle cx="32" cy="36" r="4" opacity=".55" /></g>,
  glass: <g {...s}><rect x="17" y="6" width="30" height="52" rx="7" /><path d="M24 20l8-8M24 30l16-16M30 44l12-12" opacity=".55" /></g>,
  chip: <g {...s}><rect x="20" y="20" width="24" height="24" rx="3" /><rect x="26" y="26" width="12" height="12" rx="1.5" /><path d="M26 20v-6M32 20v-6M38 20v-6M26 50v-6M32 50v-6M38 50v-6M20 26h-6M20 32h-6M20 38h-6M50 26h-6M50 32h-6M50 38h-6" /></g>,
  speaker: <g {...s}><rect x="18" y="8" width="28" height="48" rx="6" /><circle cx="32" cy="36" r="9" /><circle cx="32" cy="36" r="3" /><circle cx="32" cy="18" r="3" /></g>,
  tools: <g {...s}><path d="M18 46 40 24" /><path d="M40 24a8 8 0 1 0 6-12l-5 5-4-1-1-4 5-5a8 8 0 0 0-12 6" transform="translate(2 2)" /><path d="M14 50l4-4 4 4-4 4z" /></g>,
  machine: <g {...s}><rect x="12" y="34" width="40" height="18" rx="3" /><path d="M22 34V20h20v14M28 20v-8h8v8" /><circle cx="44" cy="43" r="3" /><path d="M18 43h14" /></g>,
  misc: <g {...s}><rect x="12" y="12" width="17" height="17" rx="4" /><rect x="35" y="12" width="17" height="17" rx="8.5" /><rect x="12" y="35" width="17" height="17" rx="8.5" /><rect x="35" y="35" width="17" height="17" rx="4" /></g>,
};

const RULES: [RegExp, string][] = [
  [/macbook|notebook/, "laptop"], [/ipad|tablet/, "tablet"], [/pelicula|hidrogel|ceramica/, "film"], [/case|capa|capinha/, "case"],
  [/fonte|carregador/, "charger"], [/cabo/, "cable"], [/adaptador/, "adapter"], [/power/, "power"], [/fone|audio/, "audio"],
  [/watch|pulseira|relogio/, "watch"], [/suporte/, "stand"], [/automotiv|veicular/, "car"], [/tela|display|lcd/, "screen"],
  [/bateria/, "battery"], [/conector|dock/, "connector"], [/flex/, "flex"], [/camera|lente/, "camera"], [/carcaca|tampa/, "back"],
  [/vidro/, "glass"], [/sensor|componente|ci-/, "chip"], [/alto-falante|microfone|campainha/, "speaker"], [/ferramenta/, "tools"],
  [/maquin|estacao|solda/, "machine"],
];

export function CategoryGlyph({ slug, className }: { slug: string; className?: string }) {
  const key = RULES.find(([r]) => r.test(slug))?.[1] ?? "misc";
  return <svg viewBox="0 0 64 64" className={className} aria-hidden>{G[key]}</svg>;
}
