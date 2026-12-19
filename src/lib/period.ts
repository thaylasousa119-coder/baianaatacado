// Períodos do dashboard, no fuso de Mossoró (America/Fortaleza, UTC-3, sem horário de verão).
const TZ_OFFSET_H = -3;

function startOfLocalDay(d: Date): Date {
  const local = new Date(d.getTime() + TZ_OFFSET_H * 3600_000);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - TZ_OFFSET_H * 3600_000);
}

export type Period = { key: string; label: string; from: Date; to: Date };

export function resolvePeriod(key?: string, de?: string, ate?: string): Period {
  const now = new Date();
  const today = startOfLocalDay(now);
  const day = 86400_000;
  switch (key) {
    case "7d": return { key, label: "Últimos 7 dias", from: new Date(today.getTime() - 6 * day), to: now };
    case "30d": return { key, label: "Últimos 30 dias", from: new Date(today.getTime() - 29 * day), to: now };
    case "mes": {
      const l = new Date(now.getTime() + TZ_OFFSET_H * 3600_000);
      const f = new Date(Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), 1) - TZ_OFFSET_H * 3600_000);
      return { key, label: "Este mês", from: f, to: now };
    }
    case "ano": {
      const l = new Date(now.getTime() + TZ_OFFSET_H * 3600_000);
      const f = new Date(Date.UTC(l.getUTCFullYear(), 0, 1) - TZ_OFFSET_H * 3600_000);
      return { key, label: "Este ano", from: f, to: now };
    }
    case "custom": {
      const f = de ? new Date(`${de}T00:00:00-03:00`) : today;
      const t = ate ? new Date(`${ate}T23:59:59-03:00`) : now;
      if (!isNaN(f.getTime()) && !isNaN(t.getTime()) && f <= t) return { key, label: `${f.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })} a ${t.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })}`, from: f, to: t };
      return { key: "hoje", label: "Hoje", from: today, to: now };
    }
    default: return { key: "hoje", label: "Hoje", from: today, to: now };
  }
}
