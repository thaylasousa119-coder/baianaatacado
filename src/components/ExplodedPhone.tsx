/**
 * Celular "se abrindo" em camadas (tampa, chassi com bateria, placa e tela), para o departamento
 * de Peças. Desenho original em SVG, montado em 3D com CSS: as camadas se separam, ficam no ar
 * e voltam a fechar, em loop. Sem JavaScript; com "reduzir movimento", aparece aberto e parado.
 */
export function ExplodedPhone({ className = "" }: { className?: string }) {
  return (
    <div className={`xp ${className}`} aria-hidden>
      <div className="xp-stack">
        {/* 1. Tampa traseira */}
        <div className="xp-layer" style={{ ["--z" as string]: "0px" }}>
          <svg viewBox="0 0 150 300">
            <defs>
              <linearGradient id="xpBack" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f5f5f7" />
                <stop offset="1" stopColor="#a7afba" />
              </linearGradient>
            </defs>
            <rect x="2" y="2" width="146" height="296" rx="26" fill="url(#xpBack)" />
            <rect x="14" y="14" width="58" height="62" rx="16" fill="#cfd4db" stroke="#fff" strokeOpacity=".6" />
            <circle cx="31" cy="32" r="10" fill="#1d1d1f" /><circle cx="31" cy="32" r="4" fill="#143180" />
            <circle cx="55" cy="58" r="10" fill="#1d1d1f" /><circle cx="55" cy="58" r="4" fill="#143180" />
            <circle cx="75" cy="170" r="34" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3" />
          </svg>
        </div>
        {/* 2. Chassi com bateria */}
        <div className="xp-layer" style={{ ["--z" as string]: "70px" }}>
          <svg viewBox="0 0 150 300">
            <rect x="2" y="2" width="146" height="296" rx="26" fill="none" stroke="#6b7480" strokeWidth="6" />
            <rect x="22" y="104" width="106" height="170" rx="12" fill="#143180" />
            <rect x="22" y="104" width="106" height="170" rx="12" fill="url(#xpBat)" />
            <defs>
              <linearGradient id="xpBat" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#0049ff" stopOpacity=".55" />
                <stop offset="1" stopColor="#071b3c" stopOpacity=".2" />
              </linearGradient>
            </defs>
            <path className="xp-charge" d="M80 160 L64 192 H76 L70 216 L88 184 H76 Z" fill="#fff" />
            <rect x="18" y="16" width="56" height="62" rx="14" fill="#1d1d1f" />
            <circle cx="33" cy="33" r="9" fill="#2c3440" /><circle cx="57" cy="58" r="9" fill="#2c3440" />
            <rect x="96" y="22" width="30" height="8" rx="4" fill="#a7afba" />
          </svg>
        </div>
        {/* 3. Placa */}
        <div className="xp-layer" style={{ ["--z" as string]: "140px" }}>
          <svg viewBox="0 0 150 300">
            <path d="M16 14 H134 Q138 14 138 18 V96 Q138 100 134 100 H90 V280 Q90 286 84 286 H22 Q16 286 16 280 Z" fill="#0b1d45" stroke="#2a5bd7" strokeWidth="1.5" />
            <rect x="28" y="26" width="34" height="34" rx="4" fill="#1d1d1f" stroke="#a7afba" strokeOpacity=".5" />
            <rect x="72" y="28" width="22" height="14" rx="2" fill="#a7afba" />
            <rect x="72" y="48" width="14" height="14" rx="2" fill="#a7afba" fillOpacity=".7" />
            <rect x="102" y="30" width="26" height="22" rx="3" fill="#1d1d1f" />
            <rect x="28" y="72" width="22" height="16" rx="2" fill="#a7afba" fillOpacity=".8" />
            <rect x="30" y="110" width="44" height="44" rx="5" fill="#1d1d1f" stroke="#0049ff" strokeOpacity=".7" />
            <rect x="40" y="120" width="24" height="24" rx="3" fill="#143180" />
            <rect x="30" y="172" width="18" height="10" rx="2" fill="#a7afba" />
            <rect x="56" y="172" width="18" height="10" rx="2" fill="#a7afba" fillOpacity=".7" />
            <rect x="30" y="196" width="44" height="12" rx="2" fill="#1d1d1f" />
            <g stroke="#3d6fe8" strokeOpacity=".7" strokeWidth="1">
              <path d="M74 132 H86 M52 154 V172 M62 88 V110 M94 42 H102" />
            </g>
            <rect className="xp-pulse" x="40" y="120" width="24" height="24" rx="3" fill="#0049ff" />
          </svg>
        </div>
        {/* 4. Tela */}
        <div className="xp-layer" style={{ ["--z" as string]: "210px" }}>
          <svg viewBox="0 0 150 300">
            <defs>
              <linearGradient id="xpScreen" x1="0" y1="0" x2=".7" y2="1">
                <stop offset="0" stopColor="#0049ff" />
                <stop offset=".6" stopColor="#143180" />
                <stop offset="1" stopColor="#071b3c" />
              </linearGradient>
            </defs>
            <rect x="2" y="2" width="146" height="296" rx="26" fill="#05070c" />
            <rect x="8" y="8" width="134" height="284" rx="21" fill="url(#xpScreen)" />
            <rect x="55" y="16" width="40" height="11" rx="5.5" fill="#05070c" />
            <rect x="8" y="8" width="60" height="284" rx="21" fill="#fff" fillOpacity=".08" />
          </svg>
        </div>
      </div>
      <i className="xp-shadow" />
    </div>
  );
}
