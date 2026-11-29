import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import QRCode from "qrcode";
import jsQR from "jsqr";

export interface DossierPdfItem {
  dossier_no?: string;
  farmer_card_no?: string;
  reception_date?: string;
  zone?: string;
  farmer_name?: string;
  culture?: string;
  phone?: string;
  superficie?: number | string | null;
  secteur?: string;
  camp?: string;
}

function escHtml(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[c] || c;
  });
}

function fmtArea(v: number | string | null | undefined): string {
  if (v === "" || v === null || v === undefined) return "—";
  const num = Number(v);
  if (!Number.isFinite(num)) return "—";
  return num.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

interface RuntimeAppSettings {
  orgName?: string;
  activeCampaign?: string;
  reportFooter?: string;
  printShowLogo?: boolean;
  printOrientation?: "landscape" | "portrait";
  unitLabel?: string;
}

function readRuntimeSettings(): Required<RuntimeAppSettings> {
  const s = (typeof window !== "undefined" && (window as unknown as { getAppSettings?: () => RuntimeAppSettings }).getAppSettings?.()) || {};
  return {
    orgName: s.orgName || "الديوان الجزائري المهني للحبوب - تعاونية الحبوب والبقول الجافة أدرار (CCLS ADRAR)",
    activeCampaign: s.activeCampaign || "2026/2027",
    reportFooter: s.reportFooter || "نظام تسيير مخزون الأسمدة - CCLS ADRAR",
    printShowLogo: s.printShowLogo !== false,
    printOrientation: s.printOrientation === "portrait" ? "portrait" : "landscape",
    unitLabel: s.unitLabel || "قنطار",
  };
}

export function buildDossiersReportHtml(
  items: DossierPdfItem[],
  pageIndex?: number,
  totalPages?: number
): string {
  const cfg = readRuntimeSettings();
  const todayStr = new Date().toLocaleDateString("fr-FR");
  const totalArea = items.reduce((sum, d) => {
    const n = Number(d.superficie || 0);
    return sum + (Number.isFinite(n) && n > 0 ? n : 0);
  }, 0);
  const pageLabel =
    pageIndex !== undefined && totalPages !== undefined
      ? `صفحة ${pageIndex + 1} من ${totalPages}`
      : `إجمالي الملفات: ${items.length}`;

  const rowsHtml = items
    .map(
      (d) => `
      <tr style="break-inside:avoid;">
        <td style="border:1px solid #cfd8dc;padding:6px 8px;text-align:center;font-weight:700;color:#1f5a3d;">${escHtml(d.dossier_no)}</td>
        <td style="border:1px solid #cfd8dc;padding:6px 8px;text-align:center;white-space:nowrap;">${escHtml(d.farmer_card_no || "—")}</td>
        <td style="border:1px solid #cfd8dc;padding:6px 8px;text-align:center;white-space:nowrap;">${escHtml(d.reception_date || "—")}</td>
        <td style="border:1px solid #cfd8dc;padding:6px 8px;text-align:right;">${escHtml(d.zone || "—")}</td>
        <td style="border:1px solid #cfd8dc;padding:6px 8px;text-align:right;font-weight:600;">${escHtml(d.farmer_name || "—")}</td>
        <td style="border:1px solid #cfd8dc;padding:6px 8px;text-align:center;">${escHtml(d.culture || "—")}</td>
        <td style="border:1px solid #cfd8dc;padding:6px 8px;text-align:center;direction:ltr;white-space:nowrap;">${escHtml(d.phone || "—")}</td>
        <td style="border:1px solid #cfd8dc;padding:6px 8px;text-align:center;">${escHtml(fmtArea(d.superficie))}</td>
        <td style="border:1px solid #cfd8dc;padding:6px 8px;text-align:center;">${escHtml(d.secteur || "/")}</td>
      </tr>`
    )
    .join("");

  const logoImg = cfg.printShowLogo
    ? `<img src="f761c70c-5eb3-4726-ab98-708bc5fb8c35.jfif" alt="CCLS" style="height:54px;width:auto;object-fit:contain;" />`
    : `<span style="width:54px;display:inline-block;"></span>`;

  return `
    <div dir="rtl" style="font-family:'Segoe UI',Tahoma,Arial,sans-serif;background:#ffffff;color:#1d2b22;padding:18px 22px;box-sizing:border-box;">
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #1f5a3d;padding-bottom:10px;margin-bottom:12px;">
        ${logoImg}
        <div style="text-align:center;">
          <div style="font-size:13px;font-weight:700;color:#1f5a3d;">${escHtml(cfg.orgName)}</div>
          <div style="font-size:17px;font-weight:700;margin-top:3px;color:#111111;">قائمة ملفات الفلاحين المسجلة - موسم ${escHtml(cfg.activeCampaign)}</div>
          <div style="font-size:11px;color:#55635a;margin-top:2px;">تاريخ الطباعة: ${escHtml(todayStr)} | ${escHtml(pageLabel)} | المساحة بهذه القائمة: ${escHtml(fmtArea(totalArea))} هكتار</div>
        </div>
        ${logoImg}
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:11.5px;color:#1d2b22;background:#ffffff;">
        <thead>
          <tr style="background:#e8f2ec;color:#1f5a3d;">
            <th style="border:1px solid #b8c9be;padding:7px 8px;text-align:center;">رقم الملف</th>
            <th style="border:1px solid #b8c9be;padding:7px 8px;text-align:center;">بطاقة الفلاح</th>
            <th style="border:1px solid #b8c9be;padding:7px 8px;text-align:center;">التاريخ</th>
            <th style="border:1px solid #b8c9be;padding:7px 8px;text-align:right;">المنطقة</th>
            <th style="border:1px solid #b8c9be;padding:7px 8px;text-align:right;">اسم الفلاح / المنتج</th>
            <th style="border:1px solid #b8c9be;padding:7px 8px;text-align:center;">الزراعة</th>
            <th style="border:1px solid #b8c9be;padding:7px 8px;text-align:center;">رقم الهاتف</th>
            <th style="border:1px solid #b8c9be;padding:7px 8px;text-align:center;">المساحة (هكتار)</th>
            <th style="border:1px solid #b8c9be;padding:7px 8px;text-align:center;">القطاع</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <div style="display:flex;justify-content:space-between;margin-top:14px;font-size:11px;color:#55635a;">
        <span>${escHtml(cfg.reportFooter)}</span>
        <span>إمضاء المسؤول: ..............................</span>
      </div>
    </div>
  `;
}

function savePdfBlob(pdf: jsPDF, filename: string): void {
  const blob = pdf.output("blob");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 4000);
}

function prepareClonedDoc(clonedDoc: Document, hostId: string): void {
  ["app", "cfg", "login", "toast", "dossiersPrintReport", "etatPrintReport", "analyticsPrintReport"].forEach((id) => {
    const el = clonedDoc.getElementById(id);
    if (el) el.remove();
  });
  const header = clonedDoc.querySelector("header");
  if (header) header.remove();

  clonedDoc.documentElement.style.cssText = "background:#ffffff;margin:0;padding:0;overflow:visible;";
  clonedDoc.body.style.cssText = "background:#ffffff;color:#111111;margin:0;padding:0;overflow:visible;";

  const clonedHost = clonedDoc.getElementById(hostId);
  if (clonedHost) {
    clonedHost.style.position = "relative";
    clonedHost.style.left = "0";
    clonedHost.style.top = "0";
    clonedHost.style.zIndex = "1";
    clonedHost.style.margin = "0";
  }
}

async function waitImages(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll("img"));
  await Promise.all(
    imgs.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((res) => {
          img.onload = () => res();
          img.onerror = () => res();
        });
      }
      if (typeof img.decode === "function") {
        await img.decode().catch(() => {});
      }
    })
  );
}

async function exportDossiersPdf(items: DossierPdfItem[]): Promise<void> {
  if (!items || !items.length) {
    throw new Error("لا توجد ملفات مسجلة للتصدير");
  }

  const ROWS_PER_PAGE = 17;
  const chunks: DossierPdfItem[][] = [];
  for (let i = 0; i < items.length; i += ROWS_PER_PAGE) {
    chunks.push(items.slice(i, i + ROWS_PER_PAGE));
  }

  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  const host = document.createElement("div");
  host.id = "pdfRenderHost";
  host.style.cssText =
    "position:fixed;left:-10000px;top:0;width:1120px;background:#ffffff;color:#1d2b22;z-index:-1;";
  document.body.appendChild(host);

  try {
    for (let idx = 0; idx < chunks.length; idx++) {
      host.innerHTML = buildDossiersReportHtml(chunks[idx], idx, chunks.length);
      await waitImages(host);

      const canvas = await html2canvas(host, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: 1120,
        onclone: (clonedDoc) => prepareClonedDoc(clonedDoc, "pdfRenderHost"),
      });

      if (!canvas.width || !canvas.height) {
        throw new Error("تعذّر رسم صفحة PDF");
      }

      const imgData = canvas.toDataURL("image/png");
      const ratio = Math.min(pageW / canvas.width, pageH / canvas.height);
      const renderW = canvas.width * ratio;
      const renderH = canvas.height * ratio;

      if (idx > 0) pdf.addPage();
      pdf.addImage(imgData, "PNG", 0, 0, renderW, renderH);
    }

    const stamp = new Date().toISOString().slice(0, 10);
    savePdfBlob(pdf, `dossiers-2026-2027-${stamp}.pdf`);
  } finally {
    host.remove();
  }
}

function printDossiersList(items: DossierPdfItem[]): void {
  const el = document.getElementById("dossiersPrintReport");
  if (!el) {
    window.print();
    return;
  }
  el.innerHTML = buildDossiersReportHtml(items);
  document.body.classList.add("printing-list");
  let printed = false;
  const cleanup = () => {
    document.body.classList.remove("printing-list");
    el.hidden = true;
    window.removeEventListener("afterprint", cleanup);
    window.removeEventListener("beforeprint", onBeforePrint);
  };
  const onBeforePrint = () => {
    printed = true;
  };
  window.addEventListener("beforeprint", onBeforePrint, { once: true });
  window.addEventListener("afterprint", cleanup, { once: true });
  try {
    window.print();
  } catch (_) {
    // fallback handled below
  }
  setTimeout(() => {
    if (!printed) {
      cleanup();
      exportDossiersPdf(items).catch((err) => console.error(err));
    }
  }, 550);
}

export type BonPrintFormat = "a4" | "half" | "2up";

export interface SlipPdfOptions {
  format?: BonPrintFormat;
}

export function buildBonQrPayload(bonNo: string): string {
  const clean = String(bonNo || "").trim();
  if (!clean) return "";
  if (typeof window !== "undefined" && window.location && /^https?:$/i.test(window.location.protocol)) {
    try {
      const base = window.location.href || window.location.origin;
      const target = new URL("verify.html", base);
      target.searchParams.set("bon", clean);
      return target.toString();
    } catch {
      return `${window.location.origin}/verify.html?bon=${encodeURIComponent(clean)}`;
    }
  }
  return `BON:${clean}`;
}

export function extractBonNoFromScan(raw: unknown): string {
  const text = String(raw ?? "").trim();
  if (!text) return "";
  if (text.length > 512) return "";

  // 1. Check URL (?verify=... or ?bon=...)
  if (/^https?:\/\//i.test(text) || text.includes("verify=") || text.includes("bon=")) {
    try {
      const parsed = new URL(text.startsWith("http") ? text : `https://local.invalid/${text.replace(/^\/+/, "")}`);
      const candidate = parsed.searchParams.get("verify") || parsed.searchParams.get("bon") || parsed.searchParams.get("bon_no");
      if (candidate) return candidate.trim();
    } catch {
      const m = text.match(/[?&](?:verify|bon|bon_no)=([^&#]+)/i);
      if (m?.[1]) {
        try {
          return decodeURIComponent(m[1]).trim();
        } catch {
          return m[1].trim();
        }
      }
    }
  }

  // 2. Check JSON payload {"bon_no":"..."} or {"bon":"..."}
  if (text.startsWith("{") && text.endsWith("}")) {
    try {
      const obj = JSON.parse(text) as Record<string, unknown>;
      const val = obj.bon_no ?? obj.bon ?? obj.verify ?? obj.id;
      if (val !== undefined && val !== null) return String(val).trim();
    } catch {
      // ignore invalid JSON
    }
  }

  // 3. Check BON:1691 or CCLS-BON:1691
  const prefixMatch = text.match(/^(?:CCLS[-_])?BON\s*[:#-]\s*([^\s|;]+)/i);
  if (prefixMatch?.[1]) {
    return prefixMatch[1].trim();
  }

  return text;
}

export async function generateBonQrSvg(bonNo: string): Promise<string> {
  const payload = buildBonQrPayload(bonNo);
  if (!payload) return "";
  const rawSvg = await QRCode.toString(payload, {
    type: "svg",
    width: 240,
    margin: 1,
    errorCorrectionLevel: "M",
    color: {
      dark: "#14221a",
      light: "#ffffff",
    },
  });
  return rawSvg
    .replace(/<svg\b/, '<svg width="78" height="78" shape-rendering="crispEdges"')
    .trim();
}

export async function generateBonQrDataUrl(bonNo: string): Promise<string> {
  const payload = buildBonQrPayload(bonNo);
  if (!payload) return "";
  try {
    const pngUrl = await QRCode.toDataURL(payload, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#14221a",
        light: "#ffffff",
      },
    });
    if (typeof pngUrl === "string" && pngUrl.startsWith("data:image/") && pngUrl.length > 100) {
      return pngUrl;
    }
  } catch {
    // Fallback to pure JS SVG data URL if canvas is blocked (e.g. Brave Shields) or unavailable
  }
  const svg = await generateBonQrSvg(bonNo);
  return svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : "";
}

export function decodeQrFromImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number
): string | null {
  if (!data || !width || !height) return null;
  const hit = jsQR(data, width, height, { inversionAttempts: "attemptBoth" });
  return hit?.data ? hit.data : null;
}

export async function decodeQrFromFile(file: File): Promise<string | null> {
  if (!file) return null;
  const objUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("تعذّر قراءة ملف الصورة"));
      img.src = objUrl;
    });
    const maxDim = 1200;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    return decodeQrFromImageData(imgData.data, w, h);
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

async function exportSlipPdf(
  sourceEl: HTMLElement | null,
  fileSuffix?: string,
  filePrefix = "accuse-dossier",
  options?: SlipPdfOptions
): Promise<void> {
  if (!sourceEl || !sourceEl.innerHTML.trim()) {
    throw new Error("لا يوجد وصل جاهز للطباعة أو التحميل");
  }

  const isLandscape = filePrefix === "etat-sortie" || Boolean(sourceEl.querySelector(".etat-doc"));
  const fmt: BonPrintFormat | undefined =
    options?.format ||
    (sourceEl.querySelector(".bon-2up-wrap")
      ? "2up"
      : sourceEl.querySelector(".bon-fmt-half")
        ? "half"
        : sourceEl.querySelector(".bon-fmt-a4")
          ? "a4"
          : undefined);
  const isHalfA5 = !isLandscape && fmt === "half";
  const hostWidth = isLandscape ? 1120 : 794;

  const host = document.createElement("div");
  host.id = "pdfSlipHost";
  host.style.cssText =
    `position:fixed;left:-10000px;top:0;width:${hostWidth}px;background:#ffffff;color:#111111;padding:${isHalfA5 ? "10px 14px" : "16px"};box-sizing:border-box;z-index:-1;direction:ltr;text-align:left;`;
  host.innerHTML =
    isLandscape || filePrefix === "bon-sortie"
      ? sourceEl.innerHTML
      : `<div class="slip-wrap">${sourceEl.innerHTML}</div>`;
  document.body.appendChild(host);

  try {
    await waitImages(host);

    const canvas = await html2canvas(host, {
      scale: 2,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: hostWidth,
      onclone: (clonedDoc) => prepareClonedDoc(clonedDoc, "pdfSlipHost"),
    });

    if (!canvas.width || !canvas.height) {
      throw new Error("تعذّر رسم الوثيقة بصيغة PDF");
    }

    const pdf = isHalfA5
      ? new jsPDF({ orientation: "landscape", unit: "mm", format: "a5" })
      : new jsPDF({
          orientation: isLandscape ? "landscape" : "portrait",
          unit: "mm",
          format: "a4",
        });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = isHalfA5 ? 4 : 5;
    const usableW = pageW - margin * 2;
    const usableH = pageH - margin * 2;
    const ratio = Math.min(usableW / canvas.width, usableH / canvas.height);
    const renderW = canvas.width * ratio;
    const renderH = canvas.height * ratio;
    const offsetX = (pageW - renderW) / 2;

    pdf.addImage(canvas.toDataURL("image/png"), "PNG", offsetX, margin, renderW, renderH);
    const cleanSuffix = String(fileSuffix || "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-|-$/g, "");
    const fmtTag = fmt && filePrefix === "bon-sortie" ? `-${fmt}` : "";
    savePdfBlob(pdf, `${filePrefix}${cleanSuffix ? "-" + cleanSuffix : ""}${fmtTag}.pdf`);
  } finally {
    host.remove();
  }
}

export interface AnalyticsReportPayload {
  filters?: {
    year?: string;
    warehouse?: string;
    product?: string;
    culture?: string;
    region?: string;
  };
  cards: Array<{ label: string; value: string }>;
  cropRows: Array<{
    culture: string;
    invoiceCount: number;
    withdrawalCount?: number;
    invoicedQty: number;
    withdrawnQty: number;
    remainingQty: number;
    invoicedValueDzd?: number;
    withdrawnValueDzd?: number;
    topProduct: string;
  }>;
  monthlyRows: Array<{
    month: string;
    label: string;
    receiptCount: number;
    receivedQty: number;
    withdrawnQty: number;
    topProduct: string;
  }>;
  remainingRows?: Array<{
    name: string;
    warehouse?: string;
    received: number;
    withdrawn: number;
    balance: number;
  }>;
}

export function buildAnalyticsReportHtml(payload: AnalyticsReportPayload): string {
  const cfg = readRuntimeSettings();
  const isFrench = document.documentElement?.lang?.toLowerCase().startsWith("fr") ?? false;
  const t = isFrench ? {
    title: "RAPPORT ANALYTIQUE DE GESTION DES STOCKS D’ENGRAIS",
    subtitle: "Tableau de bord exécutif · Synthèse des mouvements et des stocks",
    prepared: "Édité le", filters: "PÉRIMÈTRE DU RAPPORT", year: "Année", warehouse: "Magasin",
    product: "Engrais", culture: "Culture", region: "Région", all: "Tous",
    executive: "SYNTHÈSE EXÉCUTIVE", crop: "CONSOMMATION PAR CULTURE",
    monthly: "ÉVOLUTION MENSUELLE DES ENTRÉES ET LIVRAISONS", stock: "ÉTAT DES STOCKS PAR MAGASIN",
    cultureName: "Culture", invoices: "Factures", withdrawals: "Retraits", invoiced: "Facturé",
    delivered: "Livré", remaining: "Solde", rate: "Taux de livraison", value: "Valeur facturée (DA)",
    leading: "Engrais principal", month: "Mois", receipts: "Entrées", received: "Quantité reçue",
    withdrawn: "Quantité livrée", net: "Solde net", productName: "Engrais", store: "Magasin",
    signature: "Visa du responsable", management: "Direction / Service concerné",
    noData: "Aucune donnée ne correspond aux filtres sélectionnés.",
    footer: "Document de gestion interne · CCLS ADRAR", unit: cfg.unitLabel,
    total: "TOTAL", reportNo: "RAPPORT DE PILOTAGE"
  } : {
    title: "التقرير التحليلي لتسيير مخزون الأسمدة",
    subtitle: "لوحة قيادة تنفيذية · ملخص الحركة والأرصدة",
    prepared: "تاريخ الإعداد", filters: "نطاق التقرير", year: "السنة", warehouse: "المخزن",
    product: "السماد", culture: "المحصول", region: "المنطقة", all: "الكل",
    executive: "الملخص التنفيذي", crop: "استهلاك الأسمدة حسب المحصول",
    monthly: "التطور الشهري للواردات والتسليمات", stock: "حالة الأرصدة حسب المخزن",
    cultureName: "المحصول", invoices: "الفواتير", withdrawals: "السحوبات", invoiced: "المفوتر",
    delivered: "المسحوب", remaining: "المتبقي", rate: "نسبة التسليم", value: "القيمة المفوترة (دج)",
    leading: "السماد الأكثر طلباً", month: "الشهر", receipts: "عمليات الوارد", received: "الكمية الواردة",
    withdrawn: "الكمية المسحوبة", net: "صافي الحركة", productName: "السماد", store: "المخزن",
    signature: "تأشيرة المسؤول", management: "الإدارة / المصلحة المختصة",
    noData: "لا توجد بيانات مطابقة للفلاتر المحددة.",
    footer: "وثيقة تسيير داخلية · CCLS ADRAR", unit: cfg.unitLabel,
    total: "الإجمالي", reportNo: "تقرير القيادة"
  };
  const f = payload.filters || {};
  const stamp = new Date();
  const dateText = stamp.toLocaleString(isFrench ? "fr-FR" : "ar-DZ", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"
  });
  const val = (v: unknown) => escHtml(v === undefined || v === null || v === "" ? "—" : v);
  const num = (v: unknown) => fmtArea(Number(v || 0));
  const cropRows = payload.cropRows || [];
  const monthRows = payload.monthlyRows || [];
  const stockRows = payload.remainingRows || [];
  const totalInvoiced = cropRows.reduce((a, r) => a + Number(r.invoicedQty || 0), 0);
  const totalWithdrawn = cropRows.reduce((a, r) => a + Number(r.withdrawnQty || 0), 0);
  const totalRemaining = cropRows.reduce((a, r) => a + Number(r.remainingQty || 0), 0);
  const totalReceived = monthRows.reduce((a, r) => a + Number(r.receivedQty || 0), 0);
  const totalMonthlyWithdrawn = monthRows.reduce((a, r) => a + Number(r.withdrawnQty || 0), 0);
  const totalStock = stockRows.reduce((a, r) => a + Number(r.balance || 0), 0);
  const deliveryRate = totalInvoiced > 0 ? totalWithdrawn / totalInvoiced * 100 : 0;
  const filterRows = [
    [t.year, f.year || t.all], [t.warehouse, f.warehouse || t.all],
    [t.product, f.product || t.all], [t.culture, f.culture || t.all], [t.region, f.region || t.all]
  ];
  const cards = (payload.cards || []).map(c =>
    '<article class="metric"><div class="metric-label">' + val(c.label) +
    '</div><div class="metric-value">' + val(c.value) + '</div></article>'
  ).join("");
  const cropTable = cropRows.length ? cropRows.map((r, i) => {
    const pct = Number(r.invoicedQty || 0) > 0 ? Number(r.withdrawnQty || 0) / Number(r.invoicedQty || 0) * 100 : 0;
    return '<tr><td class="rank">' + (i + 1) + '</td><td class="name">' + val(r.culture) +
      '</td><td>' + val(r.invoiceCount) + '</td><td>' + val(r.withdrawalCount ?? 0) +
      '</td><td>' + num(r.invoicedQty) + '</td><td class="emphasis">' + num(r.withdrawnQty) +
      '</td><td>' + num(r.remainingQty) + '</td><td>' + num(pct) + '%</td><td>' +
      (Number(r.invoicedValueDzd || 0) > 0 ? num(r.invoicedValueDzd) : "—") +
      '</td><td>' + val(r.topProduct) + '</td></tr>';
  }).join("") : '<tr><td colspan="10" class="empty">' + t.noData + '</td></tr>';
  const monthlyTable = monthRows.length ? monthRows.map(m => {
    const net = Number(m.receivedQty || 0) - Number(m.withdrawnQty || 0);
    return '<tr><td class="name">' + val(m.label) + ' <small>(' + val(m.month) +
      ')</small></td><td>' + val(m.receiptCount) + '</td><td>' + num(m.receivedQty) +
      '</td><td>' + num(m.withdrawnQty) + '</td><td class="' + (net < 0 ? "negative" : "positive") +
      '">' + (net > 0 ? "+" : "") + num(net) + '</td><td>' + val(m.topProduct) + '</td></tr>';
  }).join("") : '<tr><td colspan="6" class="empty">' + t.noData + '</td></tr>';
  const maxMonthly = Math.max(1, ...monthRows.flatMap(m => [Number(m.receivedQty || 0), Number(m.withdrawnQty || 0)]));
  const monthlyChart = monthRows.length ? '<div class="chart-panel"><div class="chart-heading">' +
    t.monthly + '</div><div class="chart-legend"><span><i class="legend-in"></i>' + t.received +
    '</span><span><i class="legend-out"></i>' + t.withdrawn + '</span></div><div class="bar-chart">' +
    monthRows.map(m => '<div class="bar-group"><div class="bar-pair"><div class="bar-in" style="height:' +
      Math.max(2, Number(m.receivedQty || 0) / maxMonthly * 100) + '%"></div><div class="bar-out" style="height:' +
      Math.max(2, Number(m.withdrawnQty || 0) / maxMonthly * 100) + '%"></div></div><b>' +
      val(m.label || m.month) + '</b></div>').join("") + '</div></div>' : '';
  const maxCrop = Math.max(1, ...cropRows.map(r => Number(r.withdrawnQty || 0)));
  const cropChart = cropRows.length ? '<div class="chart-panel"><div class="chart-heading">' +
    t.crop + '</div><div class="rank-chart">' + cropRows.slice(0, 6).map(r =>
      '<div class="rank-row"><span>' + val(r.culture) + '</span><div class="rank-track"><i style="width:' +
      Math.max(1, Number(r.withdrawnQty || 0) / maxCrop * 100) + '%"></i></div><b>' +
      num(r.withdrawnQty) + '</b></div>').join("") + '</div></div>' : '';
  const stockTable = stockRows.length ? stockRows.map(r =>
    '<tr><td class="name">' + val(r.name) + '</td><td>' + val(r.warehouse) +
    '</td><td>' + num(r.received) + '</td><td>' + num(r.withdrawn) +
    '</td><td class="' + (Number(r.balance || 0) <= 0 ? "negative" : "positive") +
    '">' + num(r.balance) + '</td></tr>'
  ).join("") : '<tr><td colspan="5" class="empty">' + t.noData + '</td></tr>';
  const logo = cfg.printShowLogo
    ? '<img class="logo" src="f761c70c-5eb3-4726-ab98-708bc5fb8c35.jfif" alt="CCLS ADRAR">'
    : '<div class="logo-placeholder">CCLS</div>';
  const filterHtml = filterRows.map(([label, value]) =>
    '<div class="filter"><b>' + label + '</b><span>' + val(value) + '</span></div>'
  ).join("");
  const insights = [
    [t.invoiced + ' (' + t.unit + ')', num(totalInvoiced)],
    [t.delivered + ' (' + t.unit + ')', num(totalWithdrawn)],
    [t.remaining + ' (' + t.unit + ')', num(totalRemaining)],
    [t.received + ' (' + t.unit + ')', num(totalReceived)],
    [t.withdrawn + ' (' + t.unit + ')', num(totalMonthlyWithdrawn)],
    [t.rate, num(deliveryRate) + '%']
  ].map(x => '<div class="insight"><b>' + x[0] + '</b><strong>' + x[1] + '</strong></div>').join("");
  return '<style>' +
    '#analyticsPrintReport,#pdfAnalyticsHost{direction:rtl;color:#17251d;font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif}' +
    '.report-sheet{background:#fff;color:#17251d;padding:12mm 13mm 13mm;max-width:297mm;margin:0 auto;font-size:9pt;line-height:1.5}' +
    '.report-top{display:grid;grid-template-columns:62px 1fr 62px;align-items:center;gap:12px;border-bottom:4px solid #175236;padding-bottom:11px}' +
    '.logo{width:56px;height:56px;object-fit:contain}.logo-placeholder{width:56px;height:56px;border:1px solid #d5ded7;border-radius:8px;display:grid;place-items:center;color:#175236;font-weight:800}' +
    '.org{font-size:9pt;font-weight:800;color:#175236}.report-title{font-size:17pt;font-weight:800;line-height:1.3;margin:4px 0}.report-subtitle{font-size:8pt;color:#607066}' +
    '.report-meta{display:flex;justify-content:space-between;gap:12px;margin:9px 0 12px;color:#526258;font-size:8pt}' +
    '.section-title{font-size:11pt;font-weight:800;color:#175236;margin:15px 0 7px;padding-bottom:5px;border-bottom:1px solid #d8e2da;break-after:avoid}' +
    '.section-no{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:5px;background:#e8f2ec;color:#175236;font-size:8pt;margin-left:6px}' +
    '.filters{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-bottom:11px}.filter{border:1px solid #dce5de;border-radius:6px;padding:5px 7px;background:#fafcfb}.filter b{display:block;color:#65746a;font-size:7pt}.filter span{font-size:8.5pt;font-weight:700}' +
    '.metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:7px 0 10px}.metric{border:1px solid #d4e0d7;border-top:3px solid #175236;border-radius:7px;padding:8px 10px;background:#f8fbf9;break-inside:avoid}.metric-label{font-size:7.5pt;color:#65746a}.metric-value{font-size:14pt;font-weight:800;color:#175236;margin-top:3px;overflow-wrap:anywhere}' +
    '.chart-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:8px 0 12px}.chart-panel{border:1px solid #d8e2da;border-radius:7px;padding:8px 10px;background:#fff;break-inside:avoid}.chart-heading{font-size:8.5pt;font-weight:800;color:#175236;margin-bottom:6px}.chart-legend{display:flex;gap:12px;font-size:7pt;color:#647268;margin-bottom:5px}.chart-legend i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-left:4px}.legend-in{background:#1b7048}.legend-out{background:#d5a33a}.bar-chart{height:92px;display:flex;align-items:stretch;gap:5px;border-bottom:1px solid #d7e0d9;padding:3px 2px 0}.bar-group{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px}.bar-pair{height:70px;width:100%;display:flex;align-items:flex-end;justify-content:center;gap:3px}.bar-in,.bar-out{width:28%;max-width:15px;border-radius:3px 3px 0 0;min-height:2px}.bar-in{background:#1b7048}.bar-out{background:#d5a33a}.bar-group b{font-size:6.5pt;color:#59685e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.rank-chart{display:grid;gap:7px}.rank-row{display:grid;grid-template-columns:22% 1fr auto;gap:6px;align-items:center;font-size:7pt}.rank-row>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rank-track{height:8px;background:#edf1ee;border-radius:10px;overflow:hidden}.rank-track i{display:block;height:100%;background:linear-gradient(90deg,#175236,#65a77d);border-radius:10px}.rank-row>b{font-size:7pt;color:#175236;min-width:45px;text-align:left}' +
    '.insight-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:9px 0}.insight{border:1px solid #dce5de;border-radius:6px;padding:7px 9px}.insight b{display:block;font-size:7.5pt;color:#66756b}.insight strong{font-size:11pt;color:#1c3829}' +
    'table{width:100%;border-collapse:collapse;font-size:7.8pt;margin:5px 0 11px;table-layout:auto}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}th{background:#e8f2ec;color:#174a32;font-weight:800;border:1px solid #c6d5ca;padding:6px 5px;text-align:center}td{border:1px solid #d8e0da;padding:5px;text-align:center;vertical-align:middle}td.name{text-align:right;font-weight:700}td.rank{color:#718076;width:22px}td.emphasis{font-weight:800;color:#175236}td.positive{font-weight:800;color:#175236}td.negative{font-weight:800;color:#b42318}.empty{padding:13px;color:#6b776f;text-align:center}' +
    '.report-sign{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:23px;break-inside:avoid}.sign-box{border-top:1px solid #aebbb2;padding-top:7px;text-align:center;color:#56645b;font-size:8pt}.report-footer{border-top:1px solid #dce5de;margin-top:15px;padding-top:7px;display:flex;justify-content:space-between;color:#6a776e;font-size:7pt}' +
    '@page{size:A4 landscape;margin:8mm 9mm 12mm;@bottom-right{content:"' + (isFrench ? "Page " : "صفحة ") + '" counter(page) " / " counter(pages);font-size:8pt;color:#65746a}@bottom-left{content:"CCLS ADRAR";font-size:8pt;color:#65746a}}' +
    '@media print{.report-sheet{max-width:none;margin:0;padding:0}.section-title{break-after:avoid}.metrics,.filters,.insight-grid{break-inside:avoid}}' +
    '</style><div class="report-sheet" dir="' + (isFrench ? "ltr" : "rtl") + '">' +
    '<header class="report-top">' + logo + '<div style="text-align:center"><div class="org">' + val(cfg.orgName) +
    '</div><div class="report-title">' + t.title + '</div><div class="report-subtitle">' + t.subtitle +
    '</div></div>' + logo + '</header>' +
    '<div class="report-meta"><span>' + t.reportNo + ' · ' + val(f.year || t.all) +
    '</span><span>' + t.prepared + ': ' + val(dateText) + '</span></div>' +
    '<div class="section-title"><span class="section-no">01</span>' + t.filters + '</div><div class="filters">' + filterHtml + '</div>' +
    '<div class="section-title"><span class="section-no">02</span>' + t.executive + '</div>' +
    '<div class="metrics">' + (cards || (
      '<article class="metric"><div class="metric-label">' + t.invoiced + '</div><div class="metric-value">' + num(totalInvoiced) + '</div></article>' +
      '<article class="metric"><div class="metric-label">' + t.delivered + '</div><div class="metric-value">' + num(totalWithdrawn) + '</div></article>' +
      '<article class="metric"><div class="metric-label">' + t.remaining + '</div><div class="metric-value">' + num(totalRemaining) + '</div></article>' +
      '<article class="metric"><div class="metric-label">' + t.rate + '</div><div class="metric-value">' + num(deliveryRate) + '%</div></article>'
    )) + '</div><div class="insight-grid">' + insights + '</div>' +
    '<div class="chart-grid">' + monthlyChart + cropChart + '</div>' +
    '<div class="section-title"><span class="section-no">03</span>' + t.crop + '</div>' +
    '<table><thead><tr><th>#</th><th>' + t.cultureName + '</th><th>' + t.invoices + '</th><th>' + t.withdrawals +
    '</th><th>' + t.invoiced + ' (' + t.unit + ')</th><th>' + t.delivered + ' (' + t.unit + ')</th><th>' +
    t.remaining + ' (' + t.unit + ')</th><th>' + t.rate + '</th><th>' + t.value + '</th><th>' + t.leading +
    '</th></tr></thead><tbody>' + cropTable + '</tbody></table>' +
    '<div class="section-title"><span class="section-no">04</span>' + t.monthly + '</div>' +
    '<table><thead><tr><th>' + t.month + '</th><th>' + t.receipts + '</th><th>' + t.received + ' (' + t.unit +
    ')</th><th>' + t.withdrawn + ' (' + t.unit + ')</th><th>' + t.net + ' (' + t.unit + ')</th><th>' +
    t.leading + '</th></tr></thead><tbody>' + monthlyTable + '</tbody></table>' +
    (stockRows.length ? '<div class="section-title"><span class="section-no">05</span>' + t.stock + '</div>' +
      '<table><thead><tr><th>' + t.productName + '</th><th>' + t.store + '</th><th>' + t.received + ' (' + t.unit +
      ')</th><th>' + t.withdrawn + ' (' + t.unit + ')</th><th>' + t.remaining + ' (' + t.unit +
      ')</th></tr></thead><tbody>' + stockTable + '</tbody></table>' +
      '<div class="insight-grid"><div class="insight"><b>' + t.remaining + ' · ' + t.unit + '</b><strong>' +
      num(totalStock) + '</strong></div></div>' : '') +
    '<div class="report-sign"><div class="sign-box">' + t.signature + '<br><br>....................................</div>' +
    '<div class="sign-box">' + t.management + '<br><br>....................................</div></div>' +
    '<footer class="report-footer"><span>' + val(cfg.reportFooter) + '</span><span>' + t.footer + '</span></footer></div>';
}
async function exportAnalyticsPdf(payload: AnalyticsReportPayload): Promise<void> {
  const host = document.createElement("div");
  host.id = "pdfAnalyticsHost";
  host.style.cssText =
    "position:fixed;left:-10000px;top:0;width:1120px;background:#ffffff;color:#14221a;z-index:-1;";
  host.innerHTML = buildAnalyticsReportHtml(payload);
  document.body.appendChild(host);

  try {
    await waitImages(host);

    const canvas = await html2canvas(host, {
      scale: 2,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: 1120,
      onclone: (clonedDoc) => prepareClonedDoc(clonedDoc, "pdfAnalyticsHost"),
    });

    if (!canvas.width || !canvas.height) {
      throw new Error("تعذّر إنشاء صورة التقرير");
    }

    const cfg = readRuntimeSettings();
    const pdf = new jsPDF({ orientation: cfg.printOrientation, unit: "mm", format: "a4" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 4;
    const usableW = pageW - margin * 2;
    const usableH = pageH - margin * 2;

    const pxPerMm = canvas.width / usableW;
    const pageSliceHeightPx = Math.floor(usableH * pxPerMm);
    let offsetY = 0;
    let pageIdx = 0;

    while (offsetY < canvas.height) {
      const sliceH = Math.min(pageSliceHeightPx, canvas.height - offsetY);
      const sliceCanvas = document.createElement("canvas");
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = sliceH;
      const ctx = sliceCanvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
        ctx.drawImage(canvas, 0, offsetY, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
      }
      const imgData = sliceCanvas.toDataURL("image/png");
      const renderH = sliceH / pxPerMm;
      if (pageIdx > 0) pdf.addPage();
      pdf.addImage(imgData, "PNG", margin, margin, usableW, renderH);
      offsetY += sliceH;
      pageIdx += 1;
    }

    const stamp = new Date().toISOString().slice(0, 10);
    savePdfBlob(pdf, `ccls-analytics-report-${stamp}.pdf`);
  } finally {
    host.remove();
  }
}

function printAnalyticsReport(
  payload: AnalyticsReportPayload,
  onNotice?: (msg: string, isErr?: boolean) => void
): void {
  // Open synchronously from the click handler so popup blockers do not block printing.
  const printWindow = window.open("", "_blank", "width=1200,height=850");
  if (!printWindow) {
    onNotice?.(
      document.documentElement.lang?.toLowerCase().startsWith("fr")
        ? "Autorisez les fenêtres contextuelles pour imprimer le rapport A4."
        : "يرجى السماح بالنوافذ المنبثقة لطباعة التقرير بصيغة A4.",
      true
    );
    return;
  }

  const reportHtml = buildAnalyticsReportHtml(payload);
  const pageTitle = document.documentElement.lang?.toLowerCase().startsWith("fr")
    ? "Rapport analytique CCLS ADRAR"
    : "التقرير التحليلي - CCLS ADRAR";
  printWindow.document.open();
  printWindow.document.write(
    '<!doctype html><html lang="' + (document.documentElement.lang || "ar") + '">' +
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escHtml(pageTitle) + '</title><base href="' + escHtml(document.baseURI) + '">' +
    '<style>' +
    'html,body{margin:0!important;padding:0!important;background:#fff!important;color:#17251d!important}' +
    'body{font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.report-sheet{width:100%;max-width:none!important;margin:0!important;box-sizing:border-box}' +
    '@page{size:A4 landscape;margin:8mm 9mm 12mm}' +
    '@media screen{body{background:#e9eeea!important;padding:18px!important}.report-sheet{max-width:297mm!important;margin:0 auto!important;box-shadow:0 2px 18px #0002}}' +
    '@media print{html,body{width:100%;height:auto;overflow:visible}.report-sheet{box-shadow:none!important}.no-print{display:none!important}}' +
    '</style></head><body>' + reportHtml + '</body></html>'
  );
  printWindow.document.close();

  const doPrint = () => {
    try {
      printWindow.focus();
      printWindow.print();
      onNotice?.(
        document.documentElement.lang?.toLowerCase().startsWith("fr")
          ? "Le rapport A4 est prêt pour l’impression ou l’enregistrement en PDF."
          : "التقرير الاحترافي بحجم A4 جاهز للطباعة أو الحفظ بصيغة PDF."
      );
    } catch (err) {
      console.error(err);
      onNotice?.(
        document.documentElement.lang?.toLowerCase().startsWith("fr")
          ? "Impossible d’ouvrir la fenêtre d’impression."
          : "تعذّر فتح نافذة طباعة التقرير.",
        true
      );
    }
  };

  const images = Array.from(printWindow.document.images);
  if (!images.length || images.every((img) => img.complete)) {
    window.setTimeout(doPrint, 250);
  } else {
    Promise.all(images.map((img) => new Promise<void>((resolve) => {
      if (img.complete) return resolve();
      img.onload = () => resolve();
      img.onerror = () => resolve();
    }))).then(() => window.setTimeout(doPrint, 150));
  }
}

declare global {
  interface Window {
    exportDossiersPdf?: (items: DossierPdfItem[]) => Promise<void>;
    printDossiersList?: (items: DossierPdfItem[]) => void;
    exportSlipPdf?: (
      sourceEl: HTMLElement | null,
      fileSuffix?: string,
      filePrefix?: string,
      options?: SlipPdfOptions
    ) => Promise<void>;
    exportAnalyticsPdf?: (payload: AnalyticsReportPayload) => Promise<void>;
    printAnalyticsReport?: (payload: AnalyticsReportPayload, onNotice?: (msg: string, isErr?: boolean) => void) => void;
    buildBonQrPayload?: (bonNo: string) => string;
    extractBonNoFromScan?: (raw: unknown) => string;
    generateBonQrSvg?: (bonNo: string) => Promise<string>;
    generateBonQrDataUrl?: (bonNo: string) => Promise<string>;
    decodeQrFromImageData?: (data: Uint8ClampedArray, width: number, height: number) => string | null;
    decodeQrFromFile?: (file: File) => Promise<string | null>;
  }
}

window.exportDossiersPdf = exportDossiersPdf;
window.printDossiersList = printDossiersList;
window.exportSlipPdf = exportSlipPdf;
window.exportAnalyticsPdf = exportAnalyticsPdf;
window.printAnalyticsReport = printAnalyticsReport;
window.buildBonQrPayload = buildBonQrPayload;
window.extractBonNoFromScan = extractBonNoFromScan;
window.generateBonQrSvg = generateBonQrSvg;
window.generateBonQrDataUrl = generateBonQrDataUrl;
window.decodeQrFromImageData = decodeQrFromImageData;
window.decodeQrFromFile = decodeQrFromFile;
