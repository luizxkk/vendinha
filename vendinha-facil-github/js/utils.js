/**
 * Funções utilitárias de formatação, data e validação
 */
window.Utils = {
  formatBRL(value) {
    const num = Number(value);
    const safe = Number.isFinite(num) ? num : 0;
    return safe.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  },

  parseNumber(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    if (value === null || value === undefined) return 0;
    const cleaned = String(value)
      .replace(/R\$/gi, "")
      .replace(/\s+/g, "")
      .replace(/\.(?=.*\.)/g, "")
      .replace(",", ".");
    const num = parseFloat(cleaned);
    return Number.isFinite(num) ? num : 0;
  },

  parseIntSafe(value) {
    const num = parseInt(String(value ?? "").replace(/\D/g, ""), 10);
    return Number.isFinite(num) ? num : 0;
  },

  onlyDigits(str) {
    return String(str ?? "").replace(/\D/g, "");
  },

  formatPhone(phone) {
    const d = this.onlyDigits(phone);
    if (d.length === 11) {
      return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    }
    if (d.length === 10) {
      return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    }
    return String(phone ?? "");
  },

  todayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  },

  formatDateBR(dateStr) {
    if (!dateStr) return "-";
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split("-");
      return `${d}/${m}/${y}`;
    }
    return String(dateStr);
  },

  nextFirstDayOfMonth() {
    const now = new Date();
    const year = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
    const month = now.getMonth() === 11 ? 0 : now.getMonth() + 1;
    const next = new Date(year, month, 1);
    return next.toLocaleDateString("pt-BR");
  },

  isPngUrl(url) {
    if (!url) return true;
    try {
      const parsed = new URL(url.trim());
      if (!["http:", "https:"].includes(parsed.protocol)) return false;
      return parsed.pathname.toLowerCase().endsWith(".png") || url.toLowerCase().includes(".png");
    } catch (_) {
      return false;
    }
  },

  escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  buildWhatsAppUrl(phone, text) {
    let digits = this.onlyDigits(phone);
    if (digits.length === 10 || digits.length === 11) {
      digits = "55" + digits;
    }
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }
};
