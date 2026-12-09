/**
 * Cena animada do departamento de Acessórios: celular com capa, power bank, estojo de fone,
 * carregador e cabo flutuando. Desenho original em SVG (sem marcas), animado só com CSS,
 * para ficar leve no celular. Com "reduzir movimento" ligado, a cena fica parada.
 */
export function AccessoryScene({ className = "" }: { className?: string }) {
  return (
    <div className={`acc-scene ${className}`} aria-hidden>
      {/* Celular com capa (centro) */}
      <div className="acc-item acc-phone">
        <svg viewBox="0 0 160 320">
          <defs>
            <linearGradient id="accCase" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#1d3f9e" />
              <stop offset="1" stopColor="#071b3c" />
            </linearGradient>
            <linearGradient id="accScreen" x1="0" y1="0" x2="0.6" y2="1">
              <stop offset="0" stopColor="#0049ff" />
              <stop offset=".55" stopColor="#143180" />
              <stop offset="1" stopColor="#071b3c" />
            </linearGradient>
            <linearGradient id="accGlare" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity=".28" />
              <stop offset=".5" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="152" height="312" rx="30" fill="url(#accCase)" />
          <rect x="12" y="12" width="136" height="296" rx="23" fill="#0b0f1a" />
          <rect x="15" y="15" width="130" height="290" rx="21" fill="url(#accScreen)" />
          <rect x="60" y="24" width="40" height="11" rx="5.5" fill="#0b0f1a" />
          <circle cx="80" cy="150" r="44" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="1.5" />
          <circle cx="80" cy="150" r="28" fill="#fff" fillOpacity=".08" />
          <path className="acc-bolt" d="M84 128 L70 154 H81 L76 174 L92 146 H81 Z" fill="#fff" />
          <rect x="15" y="15" width="70" height="290" rx="21" fill="url(#accGlare)" />
          <rect x="54" y="292" width="52" height="4" rx="2" fill="#fff" fillOpacity=".6" />
        </svg>
      </div>
      <i className="acc-shadow s-phone" />

      {/* Power bank (esquerda) */}
      <div className="acc-item acc-bank">
        <svg viewBox="0 0 110 180">
          <defs>
            <linearGradient id="accWhite" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#dfe3ea" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="102" height="172" rx="22" fill="url(#accWhite)" stroke="#cfd4db" />
          <rect x="16" y="16" width="78" height="148" rx="14" fill="none" stroke="#e3e6eb" />
          <g className="acc-leds">
            <circle cx="34" cy="150" r="4" /><circle cx="48" cy="150" r="4" /><circle cx="62" cy="150" r="4" /><circle cx="76" cy="150" r="4" />
          </g>
          <circle cx="55" cy="72" r="20" fill="none" stroke="#a7afba" strokeWidth="1.5" />
          <path d="M57 60 L48 75 H56 L53 86 L63 70 H55 Z" fill="#a7afba" />
        </svg>
      </div>
      <i className="acc-shadow s-bank" />

      {/* Estojo de fone (direita, alto) */}
      <div className="acc-item acc-buds">
        <svg viewBox="0 0 140 110">
          <rect x="4" y="4" width="132" height="102" rx="40" fill="url(#accWhite)" stroke="#cfd4db" />
          <path d="M6 44 H134" stroke="#cfd4db" strokeWidth="1.5" />
          <circle cx="70" cy="70" r="4" fill="#0049ff" className="acc-led1" />
        </svg>
      </div>
      <i className="acc-shadow s-buds" />

      {/* Carregador de parede (direita, baixo) */}
      <div className="acc-item acc-brick">
        <svg viewBox="0 0 110 120">
          <rect x="4" y="16" width="102" height="100" rx="18" fill="url(#accWhite)" stroke="#cfd4db" />
          <rect x="36" y="4" width="8" height="16" rx="2" fill="#a7afba" />
          <rect x="66" y="4" width="8" height="16" rx="2" fill="#a7afba" />
          <rect x="38" y="84" width="34" height="10" rx="5" fill="#1d1d1f" />
          <text x="55" y="64" textAnchor="middle" fontSize="15" fontWeight="700" fill="#a7afba" fontFamily="system-ui, sans-serif">20W</text>
        </svg>
      </div>
      <i className="acc-shadow s-brick" />

      {/* Cabo com energia correndo */}
      <svg className="acc-cable" viewBox="0 0 300 120" fill="none">
        <path d="M10 20 C 60 120, 140 -20, 190 60 S 280 110, 292 70" stroke="#e3e6eb" strokeWidth="7" strokeLinecap="round" />
        <path className="acc-flow" d="M10 20 C 60 120, 140 -20, 190 60 S 280 110, 292 70" stroke="#0049ff" strokeWidth="3" strokeLinecap="round" />
      </svg>

      {/* Brilhos */}
      <i className="acc-spark k1" /><i className="acc-spark k2" /><i className="acc-spark k3" />
    </div>
  );
}
