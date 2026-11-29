export {};

type Row = Record<string, any>;
type Payload = {
  filters?: { year?: string; warehouse?: string; product?: string; culture?: string; region?: string };
  cards: Array<{ label: string; value: string }>;
  cropRows: Array<{
    culture: string; invoiceCount: number; withdrawalCount?: number; invoicedQty: number;
    withdrawnQty: number; remainingQty: number; invoicedValueDzd?: number; topProduct: string;
  }>;
  monthlyRows: Array<{
    month: string; label: string; receiptCount: number; receivedQty: number; withdrawnQty: number; topProduct: string;
  }>;
  remainingRows?: Array<{ name: string; warehouse?: string; received: number; withdrawn: number; balance: number }>;
};


const esc = (v: unknown): string => String(v ?? "—").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c] || c));
const n = (v: unknown): string => {
  const x = Number(v || 0);
  return Number.isFinite(x) ? x.toLocaleString(document.documentElement.lang?.startsWith("fr") ? "fr-FR" : "ar-DZ", { maximumFractionDigits: 2 }) : "—";
};

function decisionHtml(p: Payload): string {
  const fr = document.documentElement.lang?.toLowerCase().startsWith("fr") ?? false;
  const f = p.filters || {};
  const crop = p.cropRows || [];
  const months = p.monthlyRows || [];
  const stock = p.remainingRows || [];
  const labels = fr ? {
    project: "PROJET DE DÉCISION ADMINISTRATIVE", subject: "Portant approbation de la situation analytique de gestion des stocks d’engrais",
    director: "Le Directeur de la Coopérative des Céréales et Légumes Secs de la wilaya d’Adrar,",
    based: "Vu : ................................................................................ ;", based2: "Vu : ................................................................................ ;",
    based3: "Vu : ................................................................................ ;",
    decides: "DÉCIDE :", art1: "Article 1 : La situation analytique de gestion des stocks d’engrais, établie selon le périmètre et les indicateurs figurant en annexe, est présentée pour examen et validation par l’autorité compétente.",
    art2: "Article 2 : Les tableaux statistiques annexés font partie intégrante du présent projet et constituent le support chiffré de la situation présentée.",
    art3: "Article 3 : Après validation et signature, les services concernés assurent le suivi, le rapprochement des données et la conservation du document conformément aux procédures internes.",
    art4: "Article 4 : Le présent projet prend effet après approbation et signature par l’autorité habilitée.",
    number: "N° de décision", date: "Date", subjectLabel: "Objet", scope: "Périmètre de la situation", year: "Exercice", warehouse: "Magasin", product: "Engrais", culture: "Culture", region: "Région", all: "Tous",
    annex: "ANNEXE — SITUATION STATISTIQUE", kpi: "INDICATEURS DE SYNTHÈSE", cropTitle: "Situation par culture", monthTitle: "Mouvements mensuels", stockTitle: "Situation des stocks par magasin",
    crop: "Culture", invoices: "Factures", withdrawals: "Retraits", invoiced: "Facturé", delivered: "Livré", balance: "Solde", rate: "Taux", value: "Valeur (DA)", main: "Engrais principal",
    month: "Mois", entries: "Entrées", received: "Quantité reçue", withdrawn: "Quantité livrée", net: "Solde net", name: "Désignation", store: "Magasin",
    signature: "Le Directeur", visa: "Visa du service concerné", stamp: "Signature et cachet", prepared: "Document établi le", page: "Annexe statistique — CCLS ADRAR", empty: "Aucune donnée disponible."
  } : {
    project: "مشروع قرار إداري", subject: "يتضمن اعتماد الوضعية التحليلية لتسيير مخزون الأسمدة",
    director: "إن مدير تعاونية الحبوب والبقول الجافة لولاية أدرار،",
    based: "بمقتضى: ................................................................................؛", based2: "وبناءً على: ................................................................................؛",
    based3: "وبعد الاطلاع على: ................................................................................؛",
    decides: "يقرر ما يأتي:", art1: "المادة الأولى: تُعرض الوضعية التحليلية لتسيير مخزون الأسمدة، وفق النطاق والمؤشرات المبينة في الملحق، على السلطة المختصة لدراستها والمصادقة عليها.",
    art2: "المادة الثانية: تُعد الجداول الإحصائية المرفقة جزءاً لا يتجزأ من مشروع القرار، وتشكل السند الرقمي للوضعية المعروضة.",
    art3: "المادة الثالثة: بعد المصادقة والإمضاء، تتولى المصالح المعنية متابعة المؤشرات ومطابقة البيانات وحفظ الوثيقة وفق الإجراءات الداخلية.",
    art4: "المادة الرابعة: لا يسري هذا المشروع إلا بعد اعتماده وإمضائه من السلطة المخولة.",
    number: "رقم القرار", date: "التاريخ", subjectLabel: "الموضوع", scope: "نطاق الوضعية", year: "السنة", warehouse: "المخزن", product: "السماد", culture: "المحصول", region: "المنطقة", all: "الكل",
    annex: "الملحق — الوضعية الإحصائية", kpi: "المؤشرات الإجمالية", cropTitle: "الوضعية حسب المحصول", monthTitle: "الحركة الشهرية", stockTitle: "حالة المخزون حسب المخزن",
    crop: "المحصول", invoices: "الفواتير", withdrawals: "السحوبات", invoiced: "المفوتر", delivered: "المسحوب", balance: "المتبقي", rate: "النسبة", value: "القيمة (دج)", main: "السماد الرئيسي",
    month: "الشهر", entries: "عمليات الوارد", received: "الكمية الواردة", withdrawn: "الكمية المسحوبة", net: "صافي الحركة", name: "الصنف", store: "المخزن",
    signature: "مدير التعاونية", visa: "تأشيرة المصلحة المعنية", stamp: "الإمضاء والختم", prepared: "حرر بتاريخ", page: "الملحق الإحصائي — CCLS ADRAR", empty: "لا توجد بيانات متاحة."
  };
  const date = new Date().toLocaleDateString(fr ? "fr-FR" : "ar-DZ");
  const filters = [[labels.year, f.year || labels.all], [labels.warehouse, f.warehouse || labels.all], [labels.product, f.product || labels.all], [labels.culture, f.culture || labels.all], [labels.region, f.region || labels.all]];
  const cards = (p.cards || []).map(x => '<div class="kpi"><small>'+esc(x.label)+'</small><b>'+esc(x.value)+'</b></div>').join("");
  const cropRows = crop.length ? crop.map((r,i) => '<tr><td>'+ (i+1) +'</td><td>'+esc(r.culture)+'</td><td>'+n(r.invoiceCount)+'</td><td>'+n(r.withdrawalCount || 0)+'</td><td>'+n(r.invoicedQty)+'</td><td>'+n(r.withdrawnQty)+'</td><td>'+n(r.remainingQty)+'</td><td>'+n(Number(r.invoicedQty)>0?Number(r.withdrawnQty)/Number(r.invoicedQty)*100:0)+'%</td><td>'+n(r.invoicedValueDzd)+'</td><td>'+esc(r.topProduct)+'</td></tr>').join("") : '<tr><td colspan="10">'+labels.empty+'</td></tr>';
  const monthRows = months.length ? months.map(r => '<tr><td>'+esc(r.label || r.month)+'</td><td>'+n(r.receiptCount)+'</td><td>'+n(r.receivedQty)+'</td><td>'+n(r.withdrawnQty)+'</td><td>'+n(Number(r.receivedQty||0)-Number(r.withdrawnQty||0))+'</td><td>'+esc(r.topProduct)+'</td></tr>').join("") : '<tr><td colspan="6">'+labels.empty+'</td></tr>';
  const stockRows = stock.length ? stock.map(r => '<tr><td>'+esc(r.name)+'</td><td>'+esc(r.warehouse)+'</td><td>'+n(r.received)+'</td><td>'+n(r.withdrawn)+'</td><td>'+n(r.balance)+'</td></tr>').join("") : '<tr><td colspan="5">'+labels.empty+'</td></tr>';
  const dir = fr ? "ltr" : "rtl";
  const org = esc((window as any).getAppSettings?.()?.orgName || "تعاونية الحبوب والبقول الجافة لولاية أدرار — CCLS ADRAR");
  return `<!doctype html><html lang="${fr?"fr":"ar"}" dir="${dir}"><head><meta charset="utf-8"><title>${labels.project}</title>
  <style>
  @page{size:A4 portrait;margin:15mm 16mm 17mm}
  *{box-sizing:border-box}html,body{margin:0;background:#fff;color:#17251d;font-family:"Traditional Arabic","Amiri","Segoe UI",Tahoma,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body{font-size:12pt;line-height:1.75}.sheet{max-width:180mm;margin:0 auto}
  .letterhead{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;border-bottom:3px double #263d30;padding-bottom:9px;margin-bottom:14px;font-size:10pt;font-weight:700}
  .letterhead .side{font-size:9pt;line-height:1.5}.mark{border:1px solid #8b9b8f;border-radius:50%;width:58px;height:58px;display:grid;place-items:center;font-size:10pt;color:#244b36;font-weight:800}
  .doc-type{text-align:center;font-size:18pt;font-weight:900;margin:16px 0 5px;text-decoration:underline;text-underline-offset:6px}
  .subject{text-align:center;font-weight:700;font-size:13pt;margin:9px auto 18px;max-width:155mm}
  .meta{display:flex;justify-content:space-between;border-block:1px solid #9eaaa1;padding:5px 0;margin:12px 0 16px;font-size:10.5pt}
  .preamble{margin:8px 0 12px;font-weight:600}.legal{margin:5px 0;padding-inline-start:12px}
  .decides{text-align:center;font-weight:900;font-size:14pt;margin:16px 0 9px}
  .article{margin:8px 0;text-align:justify;line-height:1.9}.signatures{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:30px;break-inside:avoid;text-align:center}
  .sig{min-height:85px;border-top:1px solid #7d8a80;padding-top:7px;font-weight:700}.sig small{display:block;font-weight:400;margin-top:32px}
  .scope{margin:12px 0 16px;border:1px solid #aebbb1;padding:9px 12px}.scope-title{font-weight:800;text-align:center;margin-bottom:5px}
  .scope-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:3px 15px;font-size:10pt}
  .annex{break-before:page;page-break-before:always}.annex-title{text-align:center;font-weight:900;font-size:15pt;border-bottom:3px double #263d30;padding-bottom:8px;margin-bottom:12px}
  h2{font-size:12pt;margin:14px 0 6px;border-right:4px solid #315d43;padding:3px 8px;background:#f1f4f1}
  .kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:8px 0 14px}.kpi{border:1px solid #b9c5bc;padding:6px 9px;text-align:center;break-inside:avoid}.kpi small{display:block;color:#526257}.kpi b{font-size:14pt;color:#1e4d33}
  table{width:100%;border-collapse:collapse;font-size:8.5pt;margin:7px 0 14px}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}th{background:#e8eee9;font-weight:800}th,td{border:1px solid #aebbb1;padding:5px 4px;text-align:center;vertical-align:middle}td:nth-child(2){font-weight:700}
  .footer{margin-top:18px;border-top:1px solid #aebbb1;padding-top:6px;text-align:center;font-size:8pt;color:#526257}
  @media screen{body{background:#e9ece9;padding:20px}.sheet{background:white;padding:15mm 16mm;box-shadow:0 2px 20px #0002;min-height:267mm}}
  @media print{.sheet{max-width:none;margin:0}.annex{break-before:page}}
  </style></head><body><main class="sheet">
  <header class="letterhead"><div class="side">${fr ? "RÉPUBLIQUE ALGÉRIENNE DÉMOCRATIQUE ET POPULAIRE<br>Autorité de tutelle : ........................" : "الجمهورية الجزائرية الديمقراطية الشعبية<br>الجهة الوصية: ........................"}</div><div class="mark">CCLS<br>ADRAR</div><div class="side">${fr ? "Coopérative des Céréales et Légumes Secs<br>Wilaya d’Adrar" : "تعاونية الحبوب والبقول الجافة<br>ولاية أدرار"}</div></header>
  <div class="doc-type">${labels.project}</div><div class="subject">${labels.subject}</div>
  <div class="meta"><span>${labels.number}: ....................</span><span>${labels.date}: ${esc(date)}</span></div>
  <div class="preamble">${labels.director}</div>
  <div class="legal">${labels.based}</div><div class="legal">${labels.based2}</div><div class="legal">${labels.based3}</div>
  <div class="scope"><div class="scope-title">${labels.scope}</div><div class="scope-grid">${filters.map(([a,b])=>'<div><b>'+a+' :</b> '+esc(b)+'</div>').join("")}</div></div>
  <div class="decides">${labels.decides}</div>
  <p class="article">${labels.art1}</p><p class="article">${labels.art2}</p><p class="article">${labels.art3}</p><p class="article">${labels.art4}</p>
  <div class="signatures"><div class="sig">${labels.signature}<small>${labels.stamp}</small></div><div class="sig">${labels.visa}<small>....................................</small></div></div>
  <div class="footer">${labels.prepared}: ${esc(date)} · CCLS ADRAR</div>
  <section class="annex"><div class="annex-title">${labels.annex}</div><h2>${labels.kpi}</h2><div class="kpis">${cards}</div>
  <h2>${labels.cropTitle}</h2><table><thead><tr><th>#</th><th>${labels.crop}</th><th>${labels.invoices}</th><th>${labels.withdrawals}</th><th>${labels.invoiced}</th><th>${labels.delivered}</th><th>${labels.balance}</th><th>${labels.rate}</th><th>${labels.value}</th><th>${labels.main}</th></tr></thead><tbody>${cropRows}</tbody></table>
  <h2>${labels.monthTitle}</h2><table><thead><tr><th>${labels.month}</th><th>${labels.entries}</th><th>${labels.received}</th><th>${labels.withdrawn}</th><th>${labels.net}</th><th>${labels.main}</th></tr></thead><tbody>${monthRows}</tbody></table>
  ${stock.length?'<h2>'+labels.stockTitle+'</h2><table><thead><tr><th>'+labels.name+'</th><th>'+labels.store+'</th><th>'+labels.received+'</th><th>'+labels.withdrawn+'</th><th>'+labels.balance+'</th></tr></thead><tbody>'+stockRows+'</tbody></table>':''}
  <div class="footer">${labels.page}</div></section></main></body></html>`;
}

function openDecisionPrint(payload: Payload, notice?: (msg: string, isErr?: boolean) => void): void {
  const fr = document.documentElement.lang?.toLowerCase().startsWith("fr") ?? false;
  const w = window.open("", "_blank", "width=1000,height=900");
  if (!w) {
    notice?.(fr ? "Autorisez les fenêtres contextuelles pour imprimer le projet de décision." : "يرجى السماح بالنوافذ المنبثقة لفتح مشروع القرار الإداري.", true);
    return;
  }
  w.document.open();
  w.document.write(decisionHtml(payload));
  w.document.close();
  const run = () => { w.focus(); w.print(); notice?.(fr ? "Le projet de décision A4 est prêt à imprimer ou enregistrer en PDF." : "مشروع القرار الإداري A4 جاهز للطباعة أو الحفظ بصيغة PDF."); };
  w.onload = () => w.setTimeout(run, 250);
  w.setTimeout(run, 600);
}

(window as any).printAnalyticsReport = openDecisionPrint;
(window as any).exportAnalyticsPdf = async (payload: Payload) => openDecisionPrint(payload);
