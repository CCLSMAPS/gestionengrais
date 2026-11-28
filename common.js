// مشترك بين كل الصفحات: غيّر إعدادات Supabase هنا مرة واحدة فقط
// ===== أدخل بيانات مشروعك هنا (Project Settings > API) =====
const SUPABASE_URL = "https://ibznldpkdrqgcdnrxwnj.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imliem5sZHBrZHJxZ2NkbnJ4d25qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5OTUwODUsImV4cCI6MjExMDU3MTA4NX0.LUyefDjCMWnac-cytLMkmOOLIPtgr0GdsPTWAqewJfw";
// النطاق الذي يُضاف تلقائيا لاسم المستخدم (admin تصبح admin@cclsadrar.com)
const EMAIL_DOMAIN = "cclsadrar.com";
// رصيد أقل من هذا الحد (بالقنطار) يظهر بلون تحذيري (يمكن تخصيصه من الإعدادات)
const LOW_STOCK_KEY = "ccls_low_stock_threshold";
const DEFAULT_LOW_STOCK = 5;
const THEME_KEY = "ccls_theme";
const APP_SETTINGS_KEY = "ccls_app_settings";
const APP_VERSION = "2.5.0";
const USER_PREFS_PREFIX = "ccls_user_preferences_v1_";
const PERSONAL_PREF_KEYS = ["theme", "palette", "density", "numberLocale", "decimals", "language", "fontScale", "digitStyle", "calendarType", "dateFormat"];
let APP_PREF_USER_ID = null;
const FARMER_CARD_PHOTOS_KEY = "ccls_invoice_card_photos_v1";

const DEFAULT_APP_SETTINGS = {
  theme: "auto",
  palette: "agricultural",
  density: "comfortable",
  decimals: 2,
  numberLocale: "fr-FR",
  language: "ar",
  fontScale: "normal",
  digitStyle: "western",
  calendarType: "gregorian",
  dateFormat: "DD/MM/YYYY",
  threshold: DEFAULT_LOW_STOCK,
  expiryAlertDays: 30,
  unitLabel: "قنطار",
  orgName: "الديوان الجزائري المهني للحبوب - تعاونية الحبوب والبقول الجافة أدرار (CCLS ADRAR)",
  orgCity: "أدرار",
  activeCampaign: "2026/2027",
  reportFooter: "نظام تسيير مخزون الأسمدة - CCLS ADRAR",
  printShowLogo: true,
  printOrientation: "landscape",
  blockOverWithdraw: true,
  enableQueueAppointments: true,
  enableFarmerNotifications: true,
  notifyChannelDefault: "whatsapp",
  notifyTplInvoice: "تعاونية CCLS أدرار: السيد {farmer}، فاتورتكم رقم {invoice} ({product} - {qty} قنطار) جاهزة للسحب من المخزن.",
  notifyTplArrival: "تعاونية CCLS أدرار: السيد {farmer}، نُعلمكم بوصول سماد {product} للمخزن ويمكنكم التقدم للسحب وفق فاتورتكم رقم {invoice}.",
  notifyTplQueue: "تعاونية CCLS أدرار: السيد {farmer}، تم تحديد موعدكم للسحب يوم {date} برقم الدور ({queue}) في {warehouse}.",
  soundFeedback: false,
  autoLogoutMin: 0
};

function getAppSettings() {
  const merged = { ...DEFAULT_APP_SETTINGS };
  try {
    const raw = localStorage.getItem(APP_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const systemSettings = { ...parsed };
        if (APP_PREF_USER_ID) PERSONAL_PREF_KEYS.forEach(key => delete systemSettings[key]);
        Object.assign(merged, systemSettings);
        if (!APP_PREF_USER_ID) PERSONAL_PREF_KEYS.forEach(key => { if (parsed[key] !== undefined) merged[key] = parsed[key]; });
      }
    }
    const legacyThreshold = localStorage.getItem(LOW_STOCK_KEY);
    if (legacyThreshold !== null && legacyThreshold !== "" && !raw) {
      const v = Number(legacyThreshold);
      if (Number.isFinite(v) && v >= 0) merged.threshold = v;
    }
    const legacyTheme = localStorage.getItem(THEME_KEY);
    if ((legacyTheme === "light" || legacyTheme === "dark" || legacyTheme === "auto") && !raw) {
      merged.theme = legacyTheme;
    }
  } catch (_) {}
  if (APP_PREF_USER_ID) {
    try {
      const personal = JSON.parse(localStorage.getItem(USER_PREFS_PREFIX + APP_PREF_USER_ID) || "{}");
      if (personal && typeof personal === "object") PERSONAL_PREF_KEYS.forEach(key => { if (personal[key] !== undefined) merged[key] = personal[key]; });
    } catch (_) {}
  }
  merged.threshold = Number.isFinite(Number(merged.threshold)) && Number(merged.threshold) >= 0 ? Number(merged.threshold) : DEFAULT_LOW_STOCK;
  merged.expiryAlertDays = Number.isFinite(Number(merged.expiryAlertDays)) && Number(merged.expiryAlertDays) >= 1 ? Number(merged.expiryAlertDays) : 30;
  merged.decimals = [0, 1, 2].includes(Number(merged.decimals)) ? Number(merged.decimals) : 2;
  merged.autoLogoutMin = [0, 15, 30, 60].includes(Number(merged.autoLogoutMin)) ? Number(merged.autoLogoutMin) : 0;
  merged.palette = ["agricultural", "official", "calm"].includes(merged.palette) ? merged.palette : "agricultural";
  merged.numberLocale = merged.numberLocale === "ar-DZ" ? "ar-DZ" : "fr-FR";
  merged.language = merged.language === "fr" ? "fr" : "ar";
  merged.fontScale = ["large", "xlarge"].includes(merged.fontScale) ? merged.fontScale : "normal";
  merged.digitStyle = merged.digitStyle === "arabic" ? "arabic" : "western";
  merged.calendarType = ["hijri", "both"].includes(merged.calendarType) ? merged.calendarType : "gregorian";
  merged.dateFormat = ["YYYY-MM-DD", "DD-MM-YYYY", "DD/MM/YYYY"].includes(merged.dateFormat) ? merged.dateFormat : "DD/MM/YYYY";
  merged.density = merged.density === "compact" ? "compact" : "comfortable";
  merged.printOrientation = merged.printOrientation === "portrait" ? "portrait" : "landscape";
  merged.printShowLogo = merged.printShowLogo !== false;
  merged.blockOverWithdraw = merged.blockOverWithdraw !== false;
  merged.enableQueueAppointments = merged.enableQueueAppointments !== false;
  merged.enableFarmerNotifications = merged.enableFarmerNotifications !== false;
  merged.notifyChannelDefault = merged.notifyChannelDefault === "sms" ? "sms" : "whatsapp";
  merged.notifyTplInvoice = String(merged.notifyTplInvoice || DEFAULT_APP_SETTINGS.notifyTplInvoice);
  merged.notifyTplArrival = String(merged.notifyTplArrival || DEFAULT_APP_SETTINGS.notifyTplArrival);
  merged.notifyTplQueue = String(merged.notifyTplQueue || DEFAULT_APP_SETTINGS.notifyTplQueue);
  merged.soundFeedback = merged.soundFeedback === true;
  return merged;
}

function saveAppSettings(patch) {
  const next = { ...getAppSettings(), ...(patch || {}) };
  try {
    const stored = { ...next };
    if (APP_PREF_USER_ID) {
      const personal = Object.fromEntries(PERSONAL_PREF_KEYS.map(key => [key, next[key]]));
      PERSONAL_PREF_KEYS.forEach(key => delete stored[key]);
      localStorage.setItem(USER_PREFS_PREFIX + APP_PREF_USER_ID, JSON.stringify(personal));
      if (typeof sb !== "undefined" && sb && ME?.id) {
        window.cclsPreferenceSync = sb.from("user_preferences").upsert({ user_id: APP_PREF_USER_ID, preferences: personal, updated_at: new Date().toISOString() }, { onConflict: "user_id" }).then(({ error }) => ({
          ok: !error,
          error: error?.message || ""
        })).catch(error => ({ ok: false, error: error?.message || "تعذر الاتصال بقاعدة البيانات" }));
      }
    }
    localStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(stored));
    localStorage.setItem(LOW_STOCK_KEY, String(next.threshold));
    localStorage.setItem(THEME_KEY, next.theme);
  } catch (_) {}
  applyVisualSettings(next);
  window.dispatchEvent(new CustomEvent("ccls:settings-change", { detail: next }));
  return next;
}

function resetAppSettings() {
  try {
    localStorage.removeItem(APP_SETTINGS_KEY);
    if (APP_PREF_USER_ID) localStorage.removeItem(USER_PREFS_PREFIX + APP_PREF_USER_ID);
    localStorage.setItem(LOW_STOCK_KEY, String(DEFAULT_LOW_STOCK));
    localStorage.setItem(THEME_KEY, "auto");
  } catch (_) {}
  const fresh = getAppSettings();
  if (APP_PREF_USER_ID && typeof sb !== "undefined" && sb) {
    const personal = Object.fromEntries(PERSONAL_PREF_KEYS.map(key => [key, fresh[key]]));
    window.cclsPreferenceSync = sb.from("user_preferences").upsert({ user_id: APP_PREF_USER_ID, preferences: personal, updated_at: new Date().toISOString() }, { onConflict: "user_id" }).then(({ error }) => ({ ok: !error, error: error?.message || "" })).catch(error => ({ ok: false, error: error?.message || "تعذر الاتصال بقاعدة البيانات" }));
  }
  applyVisualSettings(fresh);
  window.dispatchEvent(new CustomEvent("ccls:settings-change", { detail: fresh }));
  window.dispatchEvent(new CustomEvent("ccls:threshold-change", { detail: fresh.threshold }));
  return fresh;
}

// ===== Traduction centralisée arabe / français =====
// لا تتم ترجمة القيم التي يُدخلها المستخدم؛ تقتصر المعالجة على النصوص الثابتة المطابقة للقاموس.
const CCLS_TRANSLATIONS = {
  "تسيير مخزون الأسمدة": "Gestion du stock d'engrais",
  "تسيير المخزن": "Gestion du magasin",
  "لوحة التسيير": "Tableau de gestion",
  "لوحة التحكم التحليلية": "Tableau de bord analytique",
  "إحصائيات الزراعات والمساحات": "Statistiques des cultures et des superficies",
  "المستخدمون والصلاحيات": "Utilisateurs et autorisations",
  "أذون الخروج": "Bons de sortie",
  "بوابة أعوان الأمن": "Portail des agents de sécurité",
  "استقبال ملفات الفلاحين": "Réception des dossiers des agriculteurs",
  "الإعدادات": "Paramètres",
  "خروج": "Déconnexion",
  "بحث": "Rechercher",
  "إضافة": "Ajouter",
  "حفظ": "Enregistrer",
  "إلغاء": "Annuler",
  "إغلاق": "Fermer",
  "تأكيد": "Confirmer",
  "حذف": "Supprimer",
  "تعديل": "Modifier",
  "تحديث": "Actualiser",
  "تحديث الآن": "Actualiser maintenant",
  "تصدير CSV": "Exporter en CSV",
  "تصدير PDF": "Exporter en PDF",
  "طباعة": "Imprimer",
  "طباعة القائمة": "Imprimer la liste",
  "تحميل": "Télécharger",
  "السنة": "Année",
  "التاريخ": "Date",
  "تاريخ الفاتورة": "Date de la facture",
  "رقم الفاتورة": "N° de facture",
  "رقم الملف": "N° de dossier",
  "المنطقة": "Région",
  "المخزن": "Magasin",
  "نوع المنتج": "Type de produit",
  "نوع السماد": "Type d'engrais",
  "نوع المحصول": "Type de culture",
  "الكمية": "Quantité",
  "الكمية الإجمالية": "Quantité totale",
  "الحالة": "Statut",
  "إجراء": "Action",
  "ملاحظات": "Remarques",
  "اسم المستخدم": "Nom d'utilisateur",
  "كلمة المرور": "Mot de passe",
  "الاسم الكامل": "Nom complet",
  "رقم الهاتف": "Numéro de téléphone",
  "متصل": "Connecté",
  "جارٍ التحميل...": "Chargement...",
  "جاري التحميل...": "Chargement...",
  "لا توجد بيانات مسجلة لعرضها حالياً.": "Aucune donnée enregistrée à afficher pour le moment.",
  "كل المناطق": "Toutes les régions",
  "الكل": "Tout",
  "قيد السحب": "En cours de retrait",
  "مكتملة بالكامل": "Entièrement terminée",
  "قراءة فقط": "Lecture seule",
  "تحديث البيانات": "Actualiser les données",
  "المؤشرات التنفيذية واتجاهات المخزون": "Indicateurs opérationnels et tendances du stock",
  "المخزون حسب المخزن والمنتج (بالقنطار)": "Stock par magasin et par produit (en quintaux)",
  "إجمالي الكميات المتوفرة في كل مخزن (بالقنطار)": "Quantités totales disponibles dans chaque magasin (en quintaux)",
  "الفواتير المسجلة مؤخراً": "Factures récemment enregistrées",
  "تسجيل فاتورة": "Enregistrer une facture",
  "تعديل فاتورة": "Modifier une facture",
  "حفظ الفاتورة": "Enregistrer la facture",
  "حفظ الفاتورة وإذن التسليم": "Enregistrer la facture et le bon de livraison",
  "الفلاح / المستفيد": "Agriculteur / bénéficiaire",
  "الفلاح / المؤسسة": "Agriculteur / organisme",
  "اسم الفلاح": "Nom de l'agriculteur",
  "اللقب / الاسم الأول": "Nom / prénom",
  "الاسم (Nom)": "Nom",
  "اللقب / الاسم الشخصي (Prénom)": "Prénom",
  "رقم بطاقة الفلاح": "N° de carte d'agriculteur",
  "بحث في الفواتير": "Rechercher dans les factures",
  "تسليم السماد للفلاحين": "Distribution d'engrais aux agriculteurs",
  "إصدار وطباعة إذن خروج (BON DE SORTIE)": "Émettre et imprimer un bon de sortie",
  "حفظ وإصدار إذن الخروج": "Enregistrer et émettre le bon de sortie",
  "التحقق من إذن الخروج عند البوابة (QR)": "Vérifier le bon de sortie à la porte (QR)",
  "التحقق العام من إذن الخروج": "Vérification publique du bon de sortie",
  "فحص الإذن": "Vérifier le bon",
  "مسح بالكاميرا": "Scanner avec la caméra",
  "إيقاف الكاميرا": "Arrêter la caméra",
  "طباعة الوصل": "Imprimer le reçu",
  "تحميل الوصل PDF": "Télécharger le reçu PDF",
  "أرشيف الملفات المستلمة": "Archives des dossiers reçus",
  "إنشاء مستخدم جديد وتخصيص صلاحياته": "Créer un utilisateur et définir ses autorisations",
  "إنشاء المستخدم": "Créer l'utilisateur",
  "إضافة منصب جديد": "Ajouter un nouveau rôle",
  "بحث في المستخدمين": "Rechercher des utilisateurs",
  "كل الأدوار": "Tous les rôles",
  "كل الحسابات": "Tous les comptes",
  "المفعَّلون فقط": "Comptes actifs uniquement",
  "المعلَّقون فقط": "Comptes suspendus uniquement",
  "الأسمدة المتوفرة وأسعارها": "Engrais disponibles et leurs prix",
  "الأدوار القادمة في الانتظار": "Prochains numéros dans la file d'attente",
  "حالة الأصناف المتوفرة بالمخازن": "Disponibilité des produits dans les magasins",
  "المظهر": "Apparence",
  "ملء الشاشة": "Plein écran",
  "السعر المدعّم للوحدة:": "Prix subventionné par unité :",
  "السعر المدعّم للعبوة:": "Prix subventionné par emballage :",
  "السعر TTC للوحدة:": "Prix TTC par unité :",
  "السعر TTC للعبوة:": "Prix TTC par emballage :"
};
const CCLS_I18N_ORIGINAL = new WeakMap();
function translateStaticText(root = document) {
  const french = getAppSettings().language === "fr";
  const walker = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  let node;
  while ((node = walker.nextNode())) {
    const original = CCLS_I18N_ORIGINAL.has(node) ? CCLS_I18N_ORIGINAL.get(node) : node.nodeValue;
    if (!CCLS_I18N_ORIGINAL.has(node)) CCLS_I18N_ORIGINAL.set(node, original);
    const key = original.trim();
    if (!key || node.parentElement?.closest("script,style,textarea,[contenteditable='true'],input")) continue;
    const translated = CCLS_TRANSLATIONS[key];
    if (french && translated) node.nodeValue = original.replace(key, translated);
    else if (!french && node.nodeValue !== original) node.nodeValue = original;
  }
  if (root.querySelectorAll) {
    root.querySelectorAll("[placeholder],[title],[aria-label]").forEach(el => {
      ["placeholder","title","aria-label"].forEach(attr => {
        const originalKey = "cclsI18n" + attr.replace(/(^|-)([a-z])/g, (_,a,b)=>b.toUpperCase());
        if (!el.dataset[originalKey]) el.dataset[originalKey] = el.getAttribute(attr) || "";
        const original = el.dataset[originalKey];
        const translated = CCLS_TRANSLATIONS[original];
        if (french && translated) el.setAttribute(attr, translated);
        else if (!french && original) el.setAttribute(attr, original);
      });
    });
  }
}
let CCLS_I18N_OBSERVER = null;
function refreshStaticTranslations() {
  if (typeof document === "undefined") return;
  translateStaticText(document.body || document.documentElement);
  if (!CCLS_I18N_OBSERVER && typeof MutationObserver !== "undefined" && document.body) {
    CCLS_I18N_OBSERVER = new MutationObserver(records => {
      records.forEach(record => record.addedNodes.forEach(node => {
        if (node.nodeType === 1 /* Node.ELEMENT_NODE */) translateStaticText(node);
        else if (node.nodeType === 3 /* Node.TEXT_NODE */) {
          const original = node.nodeValue;
          const key = original.trim();
          if (getAppSettings().language === "fr" && CCLS_TRANSLATIONS[key]) {
            CCLS_I18N_ORIGINAL.set(node, original);
            node.nodeValue = original.replace(key, CCLS_TRANSLATIONS[key]);
          }
        }
      }));
    });
    CCLS_I18N_OBSERVER.observe(document.body, { childList: true, subtree: true });
  }
}
window.refreshCCLSTranslations = refreshStaticTranslations;

function applyVisualSettings(settings) {
  const s = settings || getAppSettings();
  if (typeof document !== "undefined" && document.documentElement) {
    if (s.density === "compact") document.documentElement.setAttribute("data-density", "compact");
    else document.documentElement.removeAttribute("data-density");
    if (s.theme === "light" || s.theme === "dark") document.documentElement.setAttribute("data-theme", s.theme);
    else document.documentElement.removeAttribute("data-theme");
    document.documentElement.setAttribute("lang", s.language === "fr" ? "fr" : "ar");
    document.documentElement.setAttribute("dir", s.language === "fr" ? "ltr" : "rtl");
    document.documentElement.setAttribute("data-font-scale", s.fontScale || "normal");
    document.documentElement.setAttribute("data-palette", ["agricultural", "official", "calm"].includes(s.palette) ? s.palette : "agricultural");
    if (document.body) refreshStaticTranslations();
  }
}

function getLowStockThreshold() {
  try {
    const raw = localStorage.getItem(LOW_STOCK_KEY);
    if (raw !== null && raw !== "") {
      const v = Number(raw);
      if (Number.isFinite(v) && v >= 0) return v;
    }
  } catch (_) {}
  return getAppSettings().threshold;
}

window.getAppSettings = getAppSettings;
window.saveAppSettings = saveAppSettings;
window.resetAppSettings = resetAppSettings;

function normalizeDzPhone(raw) {
  const digits = String(raw || "").replace(/\D+/g, "");
  if (!digits) return { local: "", intl: "" };
  if (digits.startsWith("00213")) {
    const core = digits.slice(5);
    return core.length >= 8 ? { local: "0" + core, intl: "213" + core } : { local: "", intl: "" };
  }
  if (digits.startsWith("213")) {
    const core = digits.slice(3);
    return core.length >= 8 ? { local: "0" + core, intl: "213" + core } : { local: "", intl: "" };
  }
  if (digits.startsWith("0") && digits.length >= 9) {
    return { local: digits, intl: "213" + digits.slice(1) };
  }
  if (digits.length >= 8) {
    return { local: digits, intl: digits.length === 9 ? "213" + digits : digits };
  }
  return { local: "", intl: "" };
}

function renderNotificationMessage(templateKey, vars = {}) {
  const s = getAppSettings();
  const tpl = templateKey === "arrival"
    ? s.notifyTplArrival
    : templateKey === "queue"
    ? s.notifyTplQueue
    : s.notifyTplInvoice;
  return String(tpl || "")
    .replace(/\{farmer\}/g, String(vars.farmer || "الفلاح الكريم"))
    .replace(/\{invoice\}/g, String(vars.invoice || "—"))
    .replace(/\{product\}/g, String(vars.product || "السماد"))
    .replace(/\{qty\}/g, String(vars.qty ?? "—"))
    .replace(/\{date\}/g, String(vars.date || today()))
    .replace(/\{queue\}/g, String(vars.queue ?? "—"))
    .replace(/\{warehouse\}/g, String(vars.warehouse || "المخزن الرئيسي"));
}

function buildFarmerNotificationLinks({ phone, message }) {
  const parsed = normalizeDzPhone(phone);
  const text = String(message || "").trim();
  const waUrl = parsed.intl
    ? `https://wa.me/${encodeURIComponent(parsed.intl)}?text=${encodeURIComponent(text)}`
    : "";
  const smsUrl = parsed.local
    ? `sms:${encodeURIComponent(parsed.local)}?body=${encodeURIComponent(text)}`
    : "";
  return {
    cleanPhone: parsed.local,
    intlPhone: parsed.intl,
    waUrl,
    smsUrl
  };
}

async function dispatchFarmerNotification({
  farmer_name,
  phone,
  channel,
  event_type,
  message,
  invoice_no = null,
  product_name = null
}) {
  const s = getAppSettings();
  if (!s.enableFarmerNotifications) {
    throw new Error("نظام إشعارات الفلاحين متوقف حالياً من الإعدادات");
  }
  const ch = channel === "sms" ? "sms" : "whatsapp";
  const links = buildFarmerNotificationLinks({ phone, message });
  if (!links.cleanPhone) {
    throw new Error("رقم هاتف الفلاح غير صالح للإرسال");
  }

  let webhookSent = false;
  try {
    const sess = await sb.auth.getSession();
    const token = sess?.data?.session?.access_token;
    if (token && typeof fetch === "function") {
      const resp = await fetch("/api/notify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          farmer_name,
          phone: links.intlPhone,
          channel: ch,
          event_type,
          message
        })
      });
      if (resp.ok) {
        const resJson = await resp.json();
        webhookSent = resJson?.mode === "webhook_sent";
      }
    }
  } catch (_) {}

  const record = {
    farmer_name: String(farmer_name || "فلاح").trim(),
    phone: links.cleanPhone,
    channel: ch,
    event_type: String(event_type || "invoice_ready"),
    message: String(message || "").trim(),
    invoice_no: invoice_no ? String(invoice_no) : null,
    product_name: product_name ? String(product_name) : null,
    status: webhookSent ? "sent_gateway" : "prepared_link",
    created_by: ME?.full_name || ME?.email || null
  };

  let savedDb = false;
  try {
    const { data, error } = await sb.from("farmer_notifications").insert(record).select().single();
    if (!error && data) {
      savedDb = true;
    }
  } catch (_) {}

  if (!savedDb) {
    try {
      const key = "ccls_farmer_notifications_v1";
      const cur = JSON.parse(localStorage.getItem(key) || "[]");
      const list = Array.isArray(cur) ? cur : [];
      list.push({ id: Date.now(), created_at: new Date().toISOString(), ...record });
      localStorage.setItem(key, JSON.stringify(list.slice(-200)));
    } catch (_) {}
  }

  return { ...links, webhookSent, savedDb };
}

window.normalizeDzPhone = normalizeDzPhone;
window.renderNotificationMessage = renderNotificationMessage;
window.buildFarmerNotificationLinks = buildFarmerNotificationLinks;
window.dispatchFarmerNotification = dispatchFarmerNotification;

// ===========================================================
// الحذف الناعم وسلة المحذوفات (Soft Delete & Recycle Bin)
// ===========================================================
const RECYCLE_BIN_KEY = "ccls_recycle_bin_v1";
const INVOICE_NOTES_KEY = "ccls_invoice_notes_v1";
const SESSION_KEY_STORE = "ccls_active_session_key";

function readLocalRecycleBin() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECYCLE_BIN_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) { return []; }
}
function writeLocalRecycleBin(rows) {
  try { localStorage.setItem(RECYCLE_BIN_KEY, JSON.stringify((rows || []).slice(0, 300))); } catch (_) {}
}

function stripNonColumnFields(obj) {
  if (!obj || typeof obj !== "object") return {};
  const copy = { ...obj };
  delete copy.products;
  delete copy.invoices;
  delete copy.warehouses;
  return copy;
}

async function softDeleteItem({
  entityType,
  tableName,
  entityLabel,
  originalId,
  payload,
  localOnly = false
}) {
  const cleanPayload = stripNonColumnFields(payload || {});
  const origIdStr = String(originalId ?? cleanPayload.id ?? "");

  if (!localOnly && tableName && origIdStr) {
    const { error: delErr } = await sb.from(tableName).delete().eq("id", originalId ?? cleanPayload.id);
    if (delErr) {
      return { ok: false, error: delErr };
    }
  }

  const binRecord = {
    entity_type: String(entityType || tableName || "record"),
    entity_table: String(tableName || ""),
    entity_label: String(entityLabel || origIdStr || "سجل محذوف"),
    original_id: origIdStr || null,
    payload: cleanPayload,
    deleted_by: ME?.full_name || ME?.email || "مستخدم",
    deleted_at: new Date().toISOString()
  };

  let savedRemote = false;
  let finalEntry = { id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...binRecord, _localOnly: true };
  try {
    const { data, error } = await sb.from("recycle_bin").insert(binRecord).select().single();
    if (!error && data) {
      savedRemote = true;
      finalEntry = data;
    }
  } catch (_) {}

  const cur = readLocalRecycleBin();
  cur.unshift(finalEntry);
  writeLocalRecycleBin(cur);
  return { ok: true, savedRemote, item: finalEntry };
}

async function readRecycleBin() {
  const localRows = readLocalRecycleBin().filter(x => !x.restored_at);
  try {
    const { data, error } = await sb
      .from("recycle_bin")
      .select("*")
      .is("restored_at", null)
      .order("deleted_at", { ascending: false })
      .limit(300);
    if (!error && Array.isArray(data)) {
      const remoteIds = new Set(data.map(x => `${x.entity_table}|${x.original_id}|${x.deleted_at}`));
      const extraLocal = localRows.filter(x => x._localOnly && !remoteIds.has(`${x.entity_table}|${x.original_id}|${x.deleted_at}`));
      const merged = [...data, ...extraLocal].sort((a, b) =>
        String(b.deleted_at || "").localeCompare(String(a.deleted_at || ""))
      );
      return { rows: merged, remote: true };
    }
  } catch (_) {}
  return { rows: localRows, remote: false };
}

function syncLocalCacheAfterRestore(tableName, restoredRow) {
  const mapKey = {
    stock_adjustments: "ccls_stock_adjustments_v1",
    warehouse_transfers: "ccls_warehouse_transfers_v1",
    drivers_registry: "ccls_drivers_registry_v1",
    bon_sorties: "ccls_bons_2026_2027",
    dossier_receptions: "ccls_dossiers_2026_2027",
    pickup_appointments: "ccls_pickup_queue_v1",
    invoice_notes: INVOICE_NOTES_KEY,
    gate_verifications: "ccls_gate_verifications_v1"
  }[tableName];
  if (!mapKey || !restoredRow) return;
  try {
    const cur = JSON.parse(localStorage.getItem(mapKey) || "[]");
    const list = Array.isArray(cur) ? cur : [];
    if (!list.some(x => String(x.id) === String(restoredRow.id))) {
      list.unshift(restoredRow);
      localStorage.setItem(mapKey, JSON.stringify(list));
    }
  } catch (_) {}
}

async function restoreRecycleItem(binItem) {
  if (!binItem || !binItem.entity_table) return { ok: false, error: { message: "سجل غير صالح للاسترجاع" } };
  const tableName = binItem.entity_table;
  const clean = stripNonColumnFields(binItem.payload || {});
  let restoredRow = { ...clean };

  const localOnlyTables = new Set();
  let insertedRemote = false;
  if (!localOnlyTables.has(tableName)) {
    try {
      let { data, error } = await sb.from(tableName).insert(clean).select().single();
      if (error && error.code === "23505") {
        const { id, ...withoutId } = clean;
        const retry = await sb.from(tableName).insert(withoutId).select().single();
        data = retry.data;
        error = retry.error;
      }
      if (!error && data) {
        insertedRemote = true;
        restoredRow = data;
      } else if (error && !/does not exist|relation/i.test(error.message || "")) {
        return { ok: false, error };
      }
    } catch (_) {}
  }

  if (!insertedRemote) {
    if (!restoredRow.id) restoredRow.id = Date.now();
  }
  syncLocalCacheAfterRestore(tableName, restoredRow);

  if (binItem.id && !String(binItem.id).startsWith("local-")) {
    try {
      await sb.from("recycle_bin").update({
        restored_at: new Date().toISOString(),
        restored_by: ME?.full_name || ME?.email || "مستخدم"
      }).eq("id", binItem.id);
    } catch (_) {}
  }
  const localLeft = readLocalRecycleBin().filter(x => String(x.id) !== String(binItem.id));
  writeLocalRecycleBin(localLeft);
  return { ok: true, restoredRow };
}

async function purgeRecycleItem(binItem) {
  if (!binItem) return { ok: false };
  if (binItem.id && !String(binItem.id).startsWith("local-")) {
    const { error } = await sb.from("recycle_bin").delete().eq("id", binItem.id);
    if (error) return { ok: false, error };
  }
  const localLeft = readLocalRecycleBin().filter(x => String(x.id) !== String(binItem.id));
  writeLocalRecycleBin(localLeft);
  return { ok: true };
}

window.softDeleteItem = softDeleteItem;
window.readRecycleBin = readRecycleBin;
window.restoreRecycleItem = restoreRecycleItem;
window.purgeRecycleItem = purgeRecycleItem;

// ===========================================================
// نافذة تأكيد الحذف والعمليات الحساسة داخل الصفحة (بديل window.confirm)
// ===========================================================
let activeConfirmResolve = null;

function ensureConfirmModal() {
  if (typeof document === "undefined" || !document.body) return null;
  let backdrop = document.getElementById("cclsConfirmBackdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "cclsConfirmBackdrop";
    backdrop.className = "sticky-modal-backdrop";
    backdrop.style.zIndex = "1400";
    backdrop.hidden = true;
    backdrop.innerHTML = `
      <div class="sticky-modal" role="dialog" aria-modal="true" aria-labelledby="cclsConfirmTitle" style="max-width:460px">
        <div class="sticky-modal-head">
          <div>
            <strong id="cclsConfirmTitle" style="font-size:1.05rem;color:var(--bad)">تأكيد الحذف</strong>
            <div id="cclsConfirmMeta" style="font-size:.82rem;color:var(--mu);margin-top:2px" hidden></div>
          </div>
          <button type="button" class="f" id="cclsConfirmCloseBtn">إغلاق</button>
        </div>
        <p id="cclsConfirmMsg" style="margin:12px 0 8px;font-size:.95rem;line-height:1.6"></p>
        <div id="cclsConfirmDetails" class="info" style="margin:0 0 12px;font-size:.84rem" hidden></div>
        <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="f" id="cclsConfirmCancelBtn">إلغاء</button>
          <button type="button" class="p" id="cclsConfirmOkBtn">تأكيد الحذف</button>
        </div>
      </div>`;
    document.body.appendChild(backdrop);

    const finish = ok => {
      backdrop.hidden = true;
      const fn = activeConfirmResolve;
      activeConfirmResolve = null;
      if (typeof fn === "function") fn(ok);
    };

    backdrop.querySelector("#cclsConfirmCloseBtn").onclick = () => finish(false);
    backdrop.querySelector("#cclsConfirmCancelBtn").onclick = () => finish(false);
    backdrop.querySelector("#cclsConfirmOkBtn").onclick = () => finish(true);
    backdrop.onclick = e => { if (e.target === backdrop) finish(false); };
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && !backdrop.hidden && activeConfirmResolve) {
        finish(false);
      }
    });
  }
  return backdrop;
}

function confirmAction({
  title = "تأكيد العملية",
  meta = "",
  message = "هل أنت متأكد من المتابعة؟",
  details = "",
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  danger = true
} = {}) {
  const backdrop = ensureConfirmModal();
  if (!backdrop) return Promise.resolve(false);
  if (typeof activeConfirmResolve === "function") {
    const prev = activeConfirmResolve;
    activeConfirmResolve = null;
    prev(false);
  }
  const titleEl = backdrop.querySelector("#cclsConfirmTitle");
  const metaEl = backdrop.querySelector("#cclsConfirmMeta");
  const msgEl = backdrop.querySelector("#cclsConfirmMsg");
  const detailsEl = backdrop.querySelector("#cclsConfirmDetails");
  const okBtn = backdrop.querySelector("#cclsConfirmOkBtn");
  const cancelBtn = backdrop.querySelector("#cclsConfirmCancelBtn");

  titleEl.textContent = title;
  titleEl.style.color = danger ? "var(--bad)" : "var(--pr)";
  if (meta) {
    metaEl.textContent = meta;
    metaEl.hidden = false;
  } else {
    metaEl.textContent = "";
    metaEl.hidden = true;
  }
  msgEl.textContent = message;
  if (details) {
    detailsEl.textContent = details;
    detailsEl.hidden = false;
  } else {
    detailsEl.textContent = "";
    detailsEl.hidden = true;
  }
  cancelBtn.textContent = cancelLabel;
  okBtn.textContent = confirmLabel;
  okBtn.style.background = danger ? "var(--bad)" : "var(--pr)";
  okBtn.style.borderColor = danger ? "var(--bad)" : "var(--pr)";
  backdrop.hidden = false;
  setTimeout(() => { try { cancelBtn.focus(); } catch (_) {} }, 20);

  return new Promise(resolve => {
    activeConfirmResolve = resolve;
  });
}

function confirmDelete(message, optsOrDetails = {}) {
  const opts = typeof optsOrDetails === "string"
    ? { details: optsOrDetails }
    : (optsOrDetails || {});
  return confirmAction({
    title: opts.title || "تأكيد الحذف",
    meta: opts.meta || "",
    message: message || "هل تريد حذف هذا السجل؟",
    details: opts.details || "",
    confirmLabel: opts.confirmLabel || "تأكيد الحذف",
    cancelLabel: opts.cancelLabel || "إلغاء",
    danger: true
  });
}

window.confirmAction = confirmAction;
window.confirmDelete = confirmDelete;

// ===========================================================
// ملاحظات سريعة (Sticky Notes) على أي فاتورة
// ===========================================================
function readLocalInvoiceNotes() {
  try {
    const parsed = JSON.parse(localStorage.getItem(INVOICE_NOTES_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) { return []; }
}
function writeLocalInvoiceNotes(rows) {
  try { localStorage.setItem(INVOICE_NOTES_KEY, JSON.stringify((rows || []).slice(0, 400))); } catch (_) {}
}

async function fetchInvoiceNotes(invoiceId = null) {
  let rows = readLocalInvoiceNotes();
  let remote = false;
  try {
    let q = sb.from("invoice_notes").select("*").order("created_at", { ascending: false }).limit(400);
    if (invoiceId != null) q = q.eq("invoice_id", invoiceId);
    const { data, error } = await q;
    if (!error && Array.isArray(data)) {
      remote = true;
      if (invoiceId == null) {
        rows = data;
        writeLocalInvoiceNotes(data);
      } else {
        rows = data;
      }
    }
  } catch (_) {}
  if (!remote && invoiceId != null) {
    rows = rows.filter(n => String(n.invoice_id) === String(invoiceId));
  }
  return { rows, remote };
}

function ensureStickyNotesModal() {
  if (typeof document === "undefined" || !document.body) return null;
  let modal = document.getElementById("stickyNotesModal");
  if (modal) return modal;
  modal = document.createElement("div");
  modal.id = "stickyNotesModal";
  modal.className = "sticky-modal-backdrop";
  modal.hidden = true;
  modal.innerHTML = `
    <div class="sticky-modal" role="dialog" aria-modal="true" aria-labelledby="stickyModalTitle">
      <div class="sticky-modal-head">
        <div>
          <h3 id="stickyModalTitle" style="margin:0">ملاحظات الفاتورة</h3>
          <small id="stickyModalSub" style="color:var(--mu)"></small>
        </div>
        <button type="button" class="f" id="closeStickyModalBtn">إغلاق</button>
      </div>
      <form id="stickyNoteForm" style="margin:12px 0;grid-template-columns:1fr auto;gap:8px;align-items:end">
        <label style="grid-column:1/-1;margin:0">إضافة ملاحظة سريعة للفريق
          <textarea id="stickyNoteInput" rows="2" required placeholder="مثال: الفلاح سيُكمل الشحن غداً صباحاً / يرجى مراجعة رقم البطاقة..." style="width:100%;padding:8px 10px;border:1px solid var(--bd);border-radius:8px;background:var(--card);color:var(--tx);font-family:inherit"></textarea>
        </label>
        <label style="margin:0">الأولوية
          <select id="stickyNotePriority">
            <option value="info">معلومة عادية</option>
            <option value="urgent">تنبيه عاجل</option>
            <option value="resolved">تمت المتابعة</option>
          </select>
        </label>
        <button type="submit" class="p" id="addStickyNoteBtn">حفظ الملاحظة</button>
      </form>
      <div id="stickyNotesList" class="sticky-notes-list"></div>
    </div>`;
  document.body.appendChild(modal);
  modal.addEventListener("click", e => {
    if (e.target === modal) modal.hidden = true;
  });
  modal.querySelector("#closeStickyModalBtn").onclick = () => { modal.hidden = true; };
  return modal;
}

async function openInvoiceNotesModal({ invoiceId, invoiceRef = "", farmerName = "", onChange = null }) {
  const modal = ensureStickyNotesModal();
  if (!modal) return;
  modal.hidden = false;
  modal.querySelector("#stickyModalTitle").textContent = `ملاحظات سريعة — فاتورة ${invoiceRef || "#" + invoiceId}`;
  modal.querySelector("#stickyModalSub").textContent = farmerName ? `الفلاح: ${farmerName}` : "تواصل فوري بين المستخدمين على الفاتورة";

  let notes = [];
  let hasRemote = false;

  const renderList = () => {
    const box = modal.querySelector("#stickyNotesList");
    if (!notes.length) {
      box.innerHTML = `<p class="empty-state">لا توجد ملاحظات مسجلة على هذه الفاتورة بعد.</p>`;
      return;
    }
    const prioMeta = {
      urgent: ["عاجل", "sticky-card sticky-urgent"],
      resolved: ["تمت المتابعة ✓", "sticky-card sticky-resolved"],
      info: ["معلومة", "sticky-card sticky-info"]
    };
    box.innerHTML = notes.map(note => {
      const pm = prioMeta[note.resolved ? "resolved" : (note.priority || "info")] || prioMeta.info;
      const dt = String(note.created_at || "").slice(0, 16).replace("T", " ");
      return `
        <div class="${pm[1]}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
            <strong>${esc(note.author_name || "مستخدم")} <small style="color:var(--mu)">(${esc(pm[0])})</small></strong>
            <small style="color:var(--mu)">${esc(dt)}</small>
          </div>
          <p style="margin:0 0 8px;white-space:pre-wrap;font-size:.9rem">${esc(note.note_text)}</p>
          <div class="action-group">
            <button type="button" class="f" data-toggle-note="${esc(note.id)}">${note.resolved ? "إعادة فتح" : "تمت المتابعة ✓"}</button>
            <button type="button" class="f btn-danger" data-del-note="${esc(note.id)}">حذف</button>
          </div>
        </div>`;
    }).join("");
    if (typeof applyActionPermissions === "function") applyActionPermissions(modal);
  };

  const reload = async () => {
    const res = await fetchInvoiceNotes(invoiceId);
    notes = res.rows || [];
    hasRemote = res.remote;
    renderList();
    if (typeof onChange === "function") onChange(notes);
  };

  modal.querySelector("#stickyNoteForm").onsubmit = async e => {
    e.preventDefault();
    const txt = modal.querySelector("#stickyNoteInput").value.trim();
    if (!txt) return;
    const prio = modal.querySelector("#stickyNotePriority").value || "info";
    const row = {
      invoice_id: Number(invoiceId),
      invoice_ref: String(invoiceRef || ""),
      author_name: ME?.full_name || ME?.email || "مستخدم",
      author_role: ROLES[ME?.role] || ME?.role || "",
      priority: prio,
      note_text: txt,
      resolved: prio === "resolved"
    };
    if (hasRemote) {
      const { data, error } = await sb.from("invoice_notes").insert(row).select().single();
      if (!error && data) notes.unshift(data);
      else return toast(error?.message || "تعذّر حفظ الملاحظة", 1);
    } else {
      const localItem = { id: Date.now(), created_at: new Date().toISOString(), ...row };
      notes.unshift(localItem);
      const all = readLocalInvoiceNotes();
      all.unshift(localItem);
      writeLocalInvoiceNotes(all);
    }
    modal.querySelector("#stickyNoteInput").value = "";
    toast("تمت إضافة الملاحظة السريعة");
    renderList();
    if (typeof onChange === "function") onChange(notes);
  };

  modal.querySelector("#stickyNotesList").onclick = async e => {
    const tBtn = e.target.closest("[data-toggle-note]");
    if (tBtn) {
      const id = tBtn.dataset.toggleNote;
      const target = notes.find(x => String(x.id) === String(id));
      if (!target) return;
      const nextRes = !target.resolved;
      if (hasRemote) {
        const { error } = await sb.from("invoice_notes").update({ resolved: nextRes, priority: nextRes ? "resolved" : "info" }).eq("id", target.id);
        if (error) return toast(error.message, 1);
      }
      target.resolved = nextRes;
      target.priority = nextRes ? "resolved" : "info";
      const all = readLocalInvoiceNotes().map(x => String(x.id) === String(id) ? { ...x, resolved: nextRes, priority: target.priority } : x);
      writeLocalInvoiceNotes(all);
      renderList();
      if (typeof onChange === "function") onChange(notes);
      return;
    }
    const dBtn = e.target.closest("[data-del-note]");
    if (dBtn) {
      const id = dBtn.dataset.delNote;
      const target = notes.find(x => String(x.id) === String(id));
      if (!target) return;
      const ok = await confirmDelete("نقل هذه الملاحظة إلى سلة المحذوفات؟", {
        details: target.note_text ? target.note_text.slice(0, 140) : ""
      });
      if (!ok) return;
      const res = await softDeleteItem({
        entityType: "ملاحظة فاتورة",
        tableName: "invoice_notes",
        entityLabel: `ملاحظة على فاتورة ${target.invoice_ref || target.invoice_id}`,
        originalId: target.id,
        payload: target,
        localOnly: !hasRemote
      });
      if (!res.ok) return toast(res.error?.message || "تعذّر الحذف", 1);
      notes = notes.filter(x => String(x.id) !== String(id));
      writeLocalInvoiceNotes(readLocalInvoiceNotes().filter(x => String(x.id) !== String(id)));
      toast("نُقلت الملاحظة إلى سلة المحذوفات");
      renderList();
      if (typeof onChange === "function") onChange(notes);
    }
  };

  await reload();
}

window.fetchInvoiceNotes = fetchInvoiceNotes;
window.openInvoiceNotesModal = openInvoiceNotesModal;

// ===========================================================
// سجل جلسات المستخدمين ومراقبة الإنهاء عن بُعد
// ===========================================================
function describeDeviceLabel(uaOverride) {
  const ua = uaOverride != null ? String(uaOverride) : (typeof navigator !== "undefined" ? String(navigator.userAgent || "") : "");
  const os = /Windows/i.test(ua) ? "Windows"
    : /Android/i.test(ua) ? "Android"
    : /iPhone|iPad|iOS/i.test(ua) ? "iOS"
    : /Mac OS/i.test(ua) ? "macOS"
    : /Linux/i.test(ua) ? "Linux" : "جهاز غير معروف";
  const br = /Edg\//i.test(ua) ? "Edge"
    : /Chrome\//i.test(ua) ? "Chrome"
    : /Firefox\//i.test(ua) ? "Firefox"
    : /Safari\//i.test(ua) ? "Safari" : "متصفح";
  return `${os} · ${br}`;
}

function getOrCreateSessionKey() {
  try {
    if (typeof sessionStorage === "undefined") return "sess-" + Date.now();
    let k = sessionStorage.getItem(SESSION_KEY_STORE);
    if (!k) {
      k = (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
        ? crypto.randomUUID()
        : `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_KEY_STORE, k);
    }
    return k;
  } catch (_) {
    return "sess-" + Date.now();
  }
}

let sessionHeartbeatTimer = null;
let sessionRevokeAlerted = false;

async function syncUserSessionHeartbeat(statusOverride = "active") {
  try {
    if (!ME?.id || typeof sb?.auth?.getSession !== "function") return;
    const sess = await sb.auth.getSession();
    const token = sess?.data?.session?.access_token;
    if (!token) return;
    const sessionKey = getOrCreateSessionKey();
    const deviceLabel = describeDeviceLabel();
    const nowIso = new Date().toISOString();

    if (typeof fetch === "function") {
      try {
        const resp = await fetch("/api/sessions/heartbeat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({
            session_key: sessionKey,
            device_label: deviceLabel,
            status: statusOverride
          })
        });
        if (resp.ok) {
          const json = await resp.json();
          if (json?.revoked) {
            return handleRemoteRevocation();
          }
        }
      } catch (_) {}
    }

    // Sync with Supabase user_sessions table if installed
    try {
      const { data: existing } = await sb
        .from("user_sessions")
        .select("id, status")
        .eq("session_key", sessionKey)
        .maybeSingle();
      if (existing && existing.status === "revoked") {
        return handleRemoteRevocation();
      }
      if (existing) {
        const patch = statusOverride === "ended"
          ? { status: "ended", last_seen_at: nowIso, logout_at: nowIso }
          : { last_seen_at: nowIso };
        await sb.from("user_sessions").update(patch).eq("id", existing.id);
      } else if (statusOverride !== "ended") {
        await sb.from("user_sessions").insert({
          session_key: sessionKey,
          user_id: ME.id,
          user_email: ME.email || "",
          full_name: ME.full_name || ME.email || "مستخدم",
          role_code: ME.role || "",
          device_label: deviceLabel,
          user_agent: typeof navigator !== "undefined" ? String(navigator.userAgent || "").slice(0, 180) : "",
          status: "active",
          login_at: nowIso,
          last_seen_at: nowIso
        });
      }
    } catch (_) {}
  } catch (_) {}
}

async function handleRemoteRevocation() {
  if (sessionRevokeAlerted) return;
  sessionRevokeAlerted = true;
  clearInterval(sessionHeartbeatTimer);
  sessionHeartbeatTimer = null;
  try {
    if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(SESSION_KEY_STORE);
  } catch (_) {}
  toast("تم إنهاء هذه الجلسة عن بُعد من طرف مسؤول النظام", 1);
  setTimeout(() => { sb.auth.signOut(); }, 600);
}

function startSessionMonitor() {
  clearInterval(sessionHeartbeatTimer);
  sessionRevokeAlerted = false;
  syncUserSessionHeartbeat("active");
  sessionHeartbeatTimer = setInterval(() => syncUserSessionHeartbeat("active"), 15000);
}

function stopSessionMonitor() {
  clearInterval(sessionHeartbeatTimer);
  sessionHeartbeatTimer = null;
}

window.describeDeviceLabel = describeDeviceLabel;
window.getOrCreateSessionKey = getOrCreateSessionKey;

const PRODUCT_LOSS_PCT_KEY = "ccls_product_loss_pct_v1";
const BON_PHOTOS_KEY = "ccls_bon_photos_v1";

function readProductLossPctMap() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PRODUCT_LOSS_PCT_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_) {
    return {};
  }
}

function saveProductLossPctMap(items) {
  const map = readProductLossPctMap();
  (items || []).forEach(p => {
    if (!p) return;
    const pct = Number(p.normal_loss_pct ?? p.normalLossPct);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) return;
    const cleanPct = Number(pct.toFixed(2));
    if (p.id != null && p.id !== "") map[`id:${p.id}`] = cleanPct;
    const nameKey = String(p.name || "").trim().toUpperCase();
    if (nameKey) map[`name:${nameKey}`] = cleanPct;
  });
  try {
    localStorage.setItem(PRODUCT_LOSS_PCT_KEY, JSON.stringify(map));
  } catch (_) {}
  return map;
}

function getProductNormalLossPct(product, fallbackMap) {
  if (product && typeof product === "object") {
    const direct = Number(product.normal_loss_pct);
    if (Number.isFinite(direct) && direct >= 0) return direct;
    const map = fallbackMap || readProductLossPctMap();
    if (product.id != null && Number.isFinite(Number(map[`id:${product.id}`]))) {
      return Number(map[`id:${product.id}`]);
    }
    const nameKey = String(product.name || "").trim().toUpperCase();
    if (nameKey && Number.isFinite(Number(map[`name:${nameKey}`]))) {
      return Number(map[`name:${nameKey}`]);
    }
    return 0;
  }
  const map = fallbackMap || readProductLossPctMap();
  const strKey = String(product || "").trim().toUpperCase();
  if (strKey && Number.isFinite(Number(map[`name:${strKey}`]))) {
    return Number(map[`name:${strKey}`]);
  }
  return 0;
}

function evaluateProductLossTolerance({ lossQty = 0, baselineQty = 0, normalLossPct = 0 } = {}) {
  const loss = Math.max(0, Number(lossQty) || 0);
  const base = Math.max(0, Number(baselineQty) || 0);
  const pct = Math.min(100, Math.max(0, Number(normalLossPct) || 0));
  const allowedQty = Number(((base * pct) / 100).toFixed(4));
  const actualLossPct = base > 0 ? Number(((loss / base) * 100).toFixed(2)) : (loss > 0 ? 100 : 0);
  const hasLoss = loss > 0;
  const hasMargin = pct > 0 && base > 0;
  const withinNormal = hasLoss && hasMargin && loss <= allowedQty + 1e-6;
  const isAbnormal = hasLoss && !withinNormal;
  const excessQty = isAbnormal ? Number(Math.max(0, loss - allowedQty).toFixed(2)) : 0;
  return {
    lossQty: Number(loss.toFixed(2)),
    baselineQty: Number(base.toFixed(2)),
    normalLossPct: Number(pct.toFixed(2)),
    allowedQty: Number(allowedQty.toFixed(2)),
    excessQty,
    actualLossPct,
    hasLoss,
    hasMargin,
    withinNormal,
    isAbnormal
  };
}

window.readProductLossPctMap = readProductLossPctMap;
window.saveProductLossPctMap = saveProductLossPctMap;
window.getProductNormalLossPct = getProductNormalLossPct;
window.evaluateProductLossTolerance = evaluateProductLossTolerance;

// ===========================================================
// وحدات القياس لكل صنف: وزن الكيس والتحويل بين الكيس والقنطار والطن
// ===========================================================
const PRODUCT_UNITS_KEY = "ccls_product_units_v1";
const DEFAULT_BAG_WEIGHT_KG = 50;
const DEFAULT_PRODUCT_UNIT = "qtx";
const UNIT_LABELS = {
  qtx: "قنطار",
  bag: "كيس",
  ton: "طن",
  kg: "كغ"
};

function normalizeBagWeightKg(val, fallback = DEFAULT_BAG_WEIGHT_KG) {
  if (val === "" || val === null || val === undefined) return fallback;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 10000) return fallback;
  return Number(num.toFixed(2));
}

function normalizeUnitCode(val, fallback = DEFAULT_PRODUCT_UNIT) {
  const s = String(val || "").trim().toLowerCase();
  if (s === "bag" || s === "sac" || s === "كيس") return "bag";
  if (s === "ton" || s === "t" || s === "طن") return "ton";
  if (s === "kg" || s === "كغ") return "kg";
  if (s === "qtx" || s === "qx" || s === "قنطار") return "qtx";
  return fallback;
}

function readProductUnitsMap() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(PRODUCT_UNITS_KEY) : null;
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_) {
    return {};
  }
}

function saveProductUnitsMap(items) {
  const map = readProductUnitsMap();
  (items || []).forEach(p => {
    if (!p || typeof p !== "object") return;
    const hasBw = p.bag_weight_kg !== undefined && p.bag_weight_kg !== null && p.bag_weight_kg !== "";
    const hasDu = p.default_unit !== undefined && p.default_unit !== null && p.default_unit !== "";
    if (!hasBw && !hasDu) return;

    const existing = (p.id != null && map[`id:${p.id}`]) ||
      (p.name && map[`name:${String(p.name).trim().toUpperCase()}`]) ||
      {};
    const entry = {
      bag_weight_kg: hasBw
        ? normalizeBagWeightKg(p.bag_weight_kg, existing.bag_weight_kg ?? DEFAULT_BAG_WEIGHT_KG)
        : (existing.bag_weight_kg ?? DEFAULT_BAG_WEIGHT_KG),
      default_unit: hasDu
        ? normalizeUnitCode(p.default_unit, existing.default_unit || DEFAULT_PRODUCT_UNIT)
        : (existing.default_unit || DEFAULT_PRODUCT_UNIT)
    };
    if (entry.default_unit === "kg") entry.default_unit = "qtx";
    if (entry.bag_weight_kg <= 0 && entry.default_unit === "bag") entry.default_unit = "qtx";

    if (p.id != null && p.id !== "") map[`id:${p.id}`] = entry;
    const nameKey = String(p.name || "").trim().toUpperCase();
    if (nameKey) map[`name:${nameKey}`] = entry;
  });
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(PRODUCT_UNITS_KEY, JSON.stringify(map));
    }
  } catch (_) {}
  return map;
}

function getProductUnitMeta(product, fallbackMap) {
  const map = fallbackMap || readProductUnitsMap();
  if (product && typeof product === "object") {
    const idEntry = product.id != null ? map[`id:${product.id}`] : null;
    const nameKey = String(product.name || "").trim().toUpperCase();
    const nameEntry = nameKey ? map[`name:${nameKey}`] : null;
    const cached = idEntry || nameEntry || {};
    const bw = product.bag_weight_kg !== undefined && product.bag_weight_kg !== null && product.bag_weight_kg !== ""
      ? normalizeBagWeightKg(product.bag_weight_kg, DEFAULT_BAG_WEIGHT_KG)
      : normalizeBagWeightKg(cached.bag_weight_kg, DEFAULT_BAG_WEIGHT_KG);
    let du = product.default_unit !== undefined && product.default_unit !== null && product.default_unit !== ""
      ? normalizeUnitCode(product.default_unit, DEFAULT_PRODUCT_UNIT)
      : normalizeUnitCode(cached.default_unit, DEFAULT_PRODUCT_UNIT);
    if (du === "kg") du = "qtx";
    if (bw <= 0 && du === "bag") du = "qtx";
    return { bag_weight_kg: bw, default_unit: du };
  }
  const strKey = String(product || "").trim().toUpperCase();
  const cached = strKey ? (map[`name:${strKey}`] || {}) : {};
  const bw = normalizeBagWeightKg(cached.bag_weight_kg, DEFAULT_BAG_WEIGHT_KG);
  let du = normalizeUnitCode(cached.default_unit, DEFAULT_PRODUCT_UNIT);
  if (du === "kg") du = "qtx";
  if (bw <= 0 && du === "bag") du = "qtx";
  return { bag_weight_kg: bw, default_unit: du };
}

function getProductBagWeightKg(product, fallbackMap) {
  return getProductUnitMeta(product, fallbackMap).bag_weight_kg;
}

function getProductDefaultUnit(product, fallbackMap) {
  return getProductUnitMeta(product, fallbackMap).default_unit;
}

function convertQtyFromUnit({ qty = 0, fromUnit = "qtx", bagWeightKg = DEFAULT_BAG_WEIGHT_KG } = {}) {
  const unit = normalizeUnitCode(fromUnit, "qtx");
  const rawQty = Number(qty);
  const bw = normalizeBagWeightKg(bagWeightKg, DEFAULT_BAG_WEIGHT_KG);

  if (!Number.isFinite(rawQty) || rawQty < 0) {
    return {
      valid: false,
      error: "أدخل كمية رقمية صالحة",
      inputQty: 0,
      fromUnit: unit,
      bagWeightKg: bw,
      kg: 0,
      qtx: 0,
      tons: 0,
      bags: 0,
      bagsExact: 0,
      remainderKg: 0
    };
  }

  let kg = 0;
  if (unit === "qtx") kg = rawQty * 100;
  else if (unit === "ton") kg = rawQty * 1000;
  else if (unit === "kg") kg = rawQty;
  else if (unit === "bag") {
    if (!(bw > 0)) {
      return {
        valid: false,
        error: "هذا الصنف مضبوط كسائب بدون أكياس (وزن الكيس = 0 كغ)؛ اختر القنطار أو الطن.",
        inputQty: rawQty,
        fromUnit: unit,
        bagWeightKg: bw,
        kg: 0,
        qtx: 0,
        tons: 0,
        bags: 0,
        bagsExact: 0,
        remainderKg: 0
      };
    }
    kg = rawQty * bw;
  }

  const cleanKg = Number(kg.toFixed(4));
  const qtx = Number((cleanKg / 100).toFixed(4));
  const tons = Number((cleanKg / 1000).toFixed(4));
  const bagsExact = bw > 0 ? Number((cleanKg / bw).toFixed(4)) : 0;
  const bags = bw > 0 ? Math.floor((cleanKg + 1e-6) / bw) : 0;
  const remainderKg = bw > 0 ? Number(Math.max(0, cleanKg - bags * bw).toFixed(2)) : Number(cleanKg.toFixed(2));

  return {
    valid: true,
    error: "",
    inputQty: rawQty,
    fromUnit: unit,
    bagWeightKg: bw,
    kg: Number(cleanKg.toFixed(2)),
    qtx,
    tons,
    bags,
    bagsExact,
    remainderKg
  };
}

function convertQtyFromQuintals({ qtx = 0, bagWeightKg = DEFAULT_BAG_WEIGHT_KG } = {}) {
  return convertQtyFromUnit({ qty: qtx, fromUnit: "qtx", bagWeightKg });
}

function formatUnitEquivalents({ qtx = 0, bagWeightKg = DEFAULT_BAG_WEIGHT_KG, includeKg = false, excludeUnit = "" } = {}) {
  const conv = convertQtyFromQuintals({ qtx, bagWeightKg });
  if (!conv.valid) return "";
  const parts = [];
  if (excludeUnit !== "qtx") parts.push(`${n(conv.qtx)} قنطار`);
  if (excludeUnit !== "bag") {
    if (conv.bagWeightKg > 0) {
      const isNearInt = Math.abs(conv.bagsExact - Math.round(conv.bagsExact)) < 0.005;
      const bagTxt = isNearInt
        ? `${n(Math.round(conv.bagsExact))} كيس`
        : `${n(conv.bagsExact)} كيس`;
      parts.push(`${bagTxt} (${n(conv.bagWeightKg)} كغ)`);
    } else {
      parts.push("سائب (بدون أكياس)");
    }
  }
  if (excludeUnit !== "ton") parts.push(`${n(conv.tons)} طن`);
  if (includeKg && excludeUnit !== "kg") parts.push(`${n(conv.kg)} كغ`);
  return parts.join(" · ");
}

function unitSelectOptionsHtml(selectedUnit = "qtx", bagWeightKg = DEFAULT_BAG_WEIGHT_KG, includeKg = false) {
  const bw = normalizeBagWeightKg(bagWeightKg, DEFAULT_BAG_WEIGHT_KG);
  let sel = normalizeUnitCode(selectedUnit, "qtx");
  if (bw <= 0 && sel === "bag") sel = "qtx";
  const opts = [
    ["qtx", "قنطار (100 كغ)", false],
    ["bag", bw > 0 ? `كيس (${bw} كغ)` : "كيس (غير مفعّل - سائب)", !(bw > 0)],
    ["ton", "طن (10 قنطار)", false]
  ];
  if (includeKg) opts.push(["kg", "كيلوغرام (كغ)", false]);
  return opts
    .map(([code, label, disabled]) =>
      `<option value="${code}"${code === sel ? " selected" : ""}${disabled ? " disabled" : ""}>${esc(label)}</option>`
    )
    .join("");
}

window.UNIT_LABELS = UNIT_LABELS;
window.DEFAULT_BAG_WEIGHT_KG = DEFAULT_BAG_WEIGHT_KG;
window.readProductUnitsMap = readProductUnitsMap;
window.saveProductUnitsMap = saveProductUnitsMap;
window.getProductUnitMeta = getProductUnitMeta;
window.getProductBagWeightKg = getProductBagWeightKg;
window.getProductDefaultUnit = getProductDefaultUnit;
window.convertQtyFromUnit = convertQtyFromUnit;
window.convertQtyFromQuintals = convertQtyFromQuintals;
window.formatUnitEquivalents = formatUnitEquivalents;
window.unitSelectOptionsHtml = unitSelectOptionsHtml;

// ===========================================================
// الجداول المرجعية الديناميكية (Lookup Tables) في قاعدة البيانات
// ===========================================================
const DEFAULT_DB_LOOKUPS = {
  gate_entry_types: [
    { code: "truck_load", label: "شاحنة شحن / نقل أسمدة", sort_order: 10 },
    { code: "truck_supply", label: "شاحنة توريد / إدخال بضاعة", sort_order: 20 },
    { code: "farmer", label: "فلاح / مستفيد", sort_order: 30 },
    { code: "official", label: "زائر / مصلحة رسمية", sort_order: 40 }
  ],
  gate_purposes: [
    { code: "سحب أسمدة", label: "سحب أسمدة من المخزن", sort_order: 10 },
    { code: "إيداع أو متابعة ملف", label: "إيداع أو متابعة ملف", sort_order: 20 },
    { code: "تفريغ حمولة وارد", label: "تفريغ حمولة وارد", sort_order: 30 },
    { code: "مراجعة الإدارة", label: "مراجعة الإدارة", sort_order: 40 },
    { code: "صيانة أو خدمات", label: "صيانة أو خدمات", sort_order: 50 }
  ],
  gate_incident_types: [
    { code: "mismatch", label: "عدم تطابق الحمولة أو ترقيم الشاحنة", sort_order: 10 },
    { code: "duplicate_bon", label: "محاولة استعمال إذن خروج مكرر", sort_order: 20 },
    { code: "unauthorized", label: "دخول أو خروج بدون إذن / وثيقة", sort_order: 30 },
    { code: "dispute", label: "خلاف أو إشكال أمام البوابة", sort_order: 40 },
    { code: "facility", label: "ملاحظة أمنية حول الأبواب / الإنارة / السياج", sort_order: 50 }
  ],
  stock_adjustment_types: [
    { code: "damaged", label: "تالف (يُخصم من المخزون)", effect: "out", is_loss: true, sort_order: 10 },
    { code: "lost", label: "ضائع / عجز جرد (يُخصم من المخزون)", effect: "out", is_loss: true, sort_order: 20 },
    { code: "returned_supplier", label: "مرتجع للممون (يُخصم من المخزون)", effect: "out", is_loss: false, sort_order: 30 },
    { code: "returned_farmer", label: "مرتجع من فلاح (يُضاف للمخزون +)", effect: "in", is_loss: false, sort_order: 40 }
  ],
  crop_types: [
    { code: "BLE", label: "BLE — القمح", sort_order: 10 },
    { code: "MAIS", label: "MAIS — الذرة", sort_order: 20 },
    { code: "ORGE", label: "ORGE — الشعير", sort_order: 30 },
    { code: "AVOINE", label: "AVOINE — الشوفان / الخرطال", sort_order: 40 },
    { code: "TRITICALE", label: "TRITICALE — التريتيكال", sort_order: 50 }
  ],
  agricultural_zones: [
    { name: "ADRAR", sort_order: 10 },
    { name: "FENOUGHIL", sort_order: 20 },
    { name: "ZET KENTA", sort_order: 30 },
    { name: "HMADAT RAYA SBAA", sort_order: 40 },
    { name: "SBAA", sort_order: 50 },
    { name: "INZEGMIR", sort_order: 60 },
    { name: "TAMMEST", sort_order: 70 },
    { name: "AOULEF", sort_order: 80 },
    { name: "REGGANE", sort_order: 90 },
    { name: "TIMIMOUN", sort_order: 100 },
    { name: "TSABIT", sort_order: 110 }
  ],
  notification_event_types: [
    { code: "invoice_ready", label: "جاهزية الفاتورة للسحب", template_key: "invoice", sort_order: 10 },
    { code: "stock_arrival", label: "وصول الصنف المنتظر للمخزن", template_key: "arrival", sort_order: 20 },
    { code: "queue_reminder", label: "تذكير بموعد السحب ورقم الدور", template_key: "queue", sort_order: 30 }
  ]
};

const DB_LOOKUP_MEM_CACHE = new Map();

function lookupStorageKey(tableName) {
  return `ccls_lookup_${tableName}_v1`;
}

function readLocalLookup(tableName) {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(lookupStorageKey(tableName)) : null;
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch (_) {}
  return (DEFAULT_DB_LOOKUPS[tableName] || []).map(x => ({ ...x }));
}

function writeLocalLookup(tableName, rows) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(lookupStorageKey(tableName), JSON.stringify(rows || []));
    }
  } catch (_) {}
}

function lookupRowKey(tableName, row) {
  if (!row || typeof row !== "object") return "";
  if (tableName === "agricultural_zones") {
    return String(row.name || row.label || row.code || "").trim().toUpperCase();
  }
  return String(row.code || row.label || row.name || "").trim().toUpperCase();
}

function mergeLookupRows(tableName, primaryRows, fallbackRows) {
  const map = new Map();
  const addRow = r => {
    if (!r || typeof r !== "object" || r.active === false) return;
    const k = lookupRowKey(tableName, r);
    if (!k) return;
    if (!map.has(k)) {
      map.set(k, { ...r });
    } else {
      const cur = map.get(k);
      map.set(k, { ...cur, ...r });
    }
  };
  (fallbackRows || []).forEach(addRow);
  (primaryRows || []).forEach(addRow);
  return [...map.values()].sort((a, b) => Number(a.sort_order ?? 100) - Number(b.sort_order ?? 100));
}

async function loadDbLookup(tableName, { force = false } = {}) {
  const defaults = DEFAULT_DB_LOOKUPS[tableName] || [];
  const localRows = readLocalLookup(tableName);
  if (!force && DB_LOOKUP_MEM_CACHE.has(tableName)) {
    const cached = DB_LOOKUP_MEM_CACHE.get(tableName);
    if (Array.isArray(cached) && cached.length) return cached;
  }
  let merged = mergeLookupRows(tableName, localRows, defaults);
  try {
    if (typeof sb !== "undefined" && sb && typeof sb.from === "function") {
      const { data, error } = await sb
        .from(tableName)
        .select("*")
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true });
      if (!error && Array.isArray(data)) {
        const localOnly = localRows.filter(x => String(x.id || "").startsWith("local-"));
        merged = mergeLookupRows(tableName, [...data, ...localOnly], defaults);
        writeLocalLookup(tableName, merged);
      }
    }
  } catch (_) {}
  DB_LOOKUP_MEM_CACHE.set(tableName, merged);
  return merged;
}

let lookupCodeSeq = 0;

function makeLookupCode(tableName, labelText, explicitCode, existing = []) {
  const cleanCode = String(explicitCode || "").trim();
  if (cleanCode) {
    return tableName === "crop_types" ? cleanCode.toUpperCase() : cleanCode;
  }
  const cleanLabel = String(labelText || "").trim();
  if (tableName === "gate_purposes") return cleanLabel;
  if (tableName === "crop_types") return cleanLabel.replace(/\s+/g, " ").toUpperCase();
  const asciiSlug = cleanLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (asciiSlug.length >= 2) return asciiSlug;
  const usedCodes = new Set((existing || []).map(x => String(x.code || "").trim().toLowerCase()));
  let candidate = "";
  do {
    lookupCodeSeq += 1;
    candidate = `custom_${Date.now().toString(36)}_${lookupCodeSeq.toString(36)}`;
  } while (usedCodes.has(candidate.toLowerCase()));
  return candidate;
}

async function addDbLookupItem(tableName, payload = {}) {
  const isZone = tableName === "agricultural_zones";
  const rawLabel = String(payload.label ?? payload.name ?? "").trim();
  if (!rawLabel) {
    return { ok: false, error: { message: "يرجى إدخال الاسم أو التسمية أولاً" } };
  }

  const existing = await loadDbLookup(tableName);
  const sortOrder = Number.isFinite(Number(payload.sort_order))
    ? Number(payload.sort_order)
    : Math.max(100, existing.reduce((m, x) => Math.max(m, Number(x.sort_order || 0)), 0) + 10);

  let row;
  if (isZone) {
    const cleanName = rawLabel.replace(/\s+/g, " ").toUpperCase();
    const dup = existing.some(x => String(x.name || "").trim().toUpperCase() === cleanName);
    if (dup) return { ok: false, error: { message: "هذا الخيار مسجل بالفعل في القائمة" } };
    row = {
      name: cleanName,
      active: true,
      sort_order: sortOrder,
      created_by: typeof ME !== "undefined" && ME ? (ME.full_name || ME.email || null) : null
    };
  } else {
    const code = makeLookupCode(tableName, rawLabel, payload.code, existing);
    const normLabel = rawLabel.replace(/\s+/g, " ").toLowerCase();
    const normCode = code.toLowerCase();
    const dup = existing.some(x =>
      String(x.code || "").trim().toLowerCase() === normCode ||
      String(x.label || "").trim().replace(/\s+/g, " ").toLowerCase() === normLabel
    );
    if (dup) return { ok: false, error: { message: "هذا الخيار مسجل بالفعل في القائمة" } };
    row = {
      code,
      label: rawLabel,
      active: true,
      sort_order: sortOrder,
      created_by: typeof ME !== "undefined" && ME ? (ME.full_name || ME.email || null) : null
    };
    if (tableName === "stock_adjustment_types") {
      row.effect = payload.effect === "in" ? "in" : "out";
      row.is_loss = Boolean(payload.is_loss);
    } else if (tableName === "notification_event_types") {
      row.template_key = ["invoice", "arrival", "queue"].includes(payload.template_key)
        ? payload.template_key
        : "invoice";
    }
  }

  let saved = { id: `local-${Date.now()}`, ...row };
  let remote = false;
  try {
    if (typeof sb !== "undefined" && sb && typeof sb.from === "function") {
      const { data, error } = await sb.from(tableName).insert(row).select().single();
      if (!error && data) {
        saved = data;
        remote = true;
      } else if (error && !/does not exist|relation|schema cache/i.test(error.message || "")) {
        return { ok: false, error };
      }
    }
  } catch (_) {}

  const updated = mergeLookupRows(tableName, [...existing, saved], DEFAULT_DB_LOOKUPS[tableName] || []);
  writeLocalLookup(tableName, updated);
  DB_LOOKUP_MEM_CACHE.set(tableName, updated);
  return { ok: true, item: saved, items: updated, remote };
}

function getLookupLabel(items, value, fallback = "") {
  const key = String(value || "").trim().toLowerCase();
  if (!key) return fallback;
  const match = (items || []).find(x =>
    String(x.code || "").trim().toLowerCase() === key ||
    String(x.name || "").trim().toLowerCase() === key
  );
  return match ? (match.label || match.name || match.code || fallback) : (fallback || value);
}

function isAddStockAdjustment(adjType, adjTypesList) {
  const key = String(adjType || "").trim().toLowerCase();
  if (!key) return false;
  const list = Array.isArray(adjTypesList) && adjTypesList.length
    ? adjTypesList
    : (DB_LOOKUP_MEM_CACHE.get("stock_adjustment_types") || readLocalLookup("stock_adjustment_types"));
  const hit = list.find(x => String(x.code || "").trim().toLowerCase() === key);
  if (hit && (hit.effect === "in" || hit.effect === "out")) return hit.effect === "in";
  return key === "returned_farmer";
}

function isLossStockAdjustment(adjType, adjTypesList) {
  const key = String(adjType || "").trim().toLowerCase();
  if (!key) return false;
  const list = Array.isArray(adjTypesList) && adjTypesList.length
    ? adjTypesList
    : (DB_LOOKUP_MEM_CACHE.get("stock_adjustment_types") || readLocalLookup("stock_adjustment_types"));
  const hit = list.find(x => String(x.code || "").trim().toLowerCase() === key);
  if (hit && typeof hit.is_loss === "boolean") return hit.is_loss;
  return key === "damaged" || key === "lost";
}

window.DEFAULT_DB_LOOKUPS = DEFAULT_DB_LOOKUPS;
window.loadDbLookup = loadDbLookup;
window.addDbLookupItem = addDbLookupItem;
window.getLookupLabel = getLookupLabel;
window.isAddStockAdjustment = isAddStockAdjustment;
window.isLossStockAdjustment = isLossStockAdjustment;


// ===========================================================
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const n = v => {
  const s = getAppSettings();
  return new Intl.NumberFormat(s.numberLocale || "fr-FR", { maximumFractionDigits: s.decimals, numberingSystem: s.digitStyle === "arabic" ? "arab" : "latn" }).format(Number(v));
};
function formatUserDate(value, options = {}) {
  if (!value) return "—";
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(raw + "T12:00:00") : new Date(value);
  if (Number.isNaN(date.getTime())) return raw;
  const s = getAppSettings();
  const locale = s.language === "fr" ? "fr-FR" : "ar-DZ";
  const numberingSystem = s.digitStyle === "arabic" ? "arab" : "latn";
  if (options.includeTime) return new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short", numberingSystem }).format(date);
  const digits = value => numberingSystem === "arab"
    ? String(value).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[Number(d)])
    : String(value);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = String(date.getFullYear());
  const gregorian = s.dateFormat === "YYYY-MM-DD" ? `${year}-${month}-${day}`
    : s.dateFormat === "DD-MM-YYYY" ? `${day}-${month}-${year}`
    : `${day}/${month}/${year}`;
  const formatted = digits(gregorian);
  if (s.calendarType === "gregorian") return formatted;
  let hijri;
  try {
    hijri = new Intl.DateTimeFormat(locale, {
      day: "2-digit", month: "2-digit", year: "numeric",
      calendar: "islamic-umalqura", numberingSystem
    }).format(date);
  } catch (_) {
    return formatted + (s.language === "fr" ? " (calendrier hégirien indisponible)" : " (التقويم الهجري غير مدعوم على هذا الجهاز)");
  }
  return s.calendarType === "hijri" ? hijri : formatted + " / " + hijri;
}

window.formatUserDate = formatUserDate;
window.formatUserNumber = n;
window.formatUserTime = function(value = new Date()) {
  const s = getAppSettings();
  const locale = s.language === "fr" ? "fr-FR" : "ar-DZ";
  const numberingSystem = s.digitStyle === "arabic" ? "arab" : "latn";
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", numberingSystem }).format(date);
};

let CCLS_MAINTENANCE = { enabled: false, message: "", updated_at: null };
function ensureMaintenanceBanner() {
  if (typeof document === "undefined" || !document.body) return null;
  let el = document.getElementById("cclsMaintenanceBanner");
  if (!el) {
    el = document.createElement("div");
    el.id = "cclsMaintenanceBanner";
    el.setAttribute("role", "status");
    el.style.cssText = "display:none;position:sticky;top:0;z-index:99999;padding:12px 16px;background:#fff3cd;color:#664d03;border-bottom:2px solid #ffda6a;text-align:center;font-weight:700";
    document.body.insertBefore(el, document.body.firstChild);
  }
  return el;
}
function renderMaintenanceBanner() {
  const el = ensureMaintenanceBanner();
  if (!el) return;
  el.style.display = CCLS_MAINTENANCE.enabled ? "block" : "none";
  const isFrench = document.documentElement?.lang === "fr";
  el.textContent = CCLS_MAINTENANCE.enabled
    ? (isFrench ? "Mode maintenance activé — consultation autorisée, modifications suspendues. " : "وضع الصيانة مفعّل — القراءة متاحة والتعديلات متوقفة. ") + (CCLS_MAINTENANCE.message || (isFrench ? "Merci de votre compréhension." : "نعتذر عن الإزعاج."))
    : "";
  if (document.documentElement) document.documentElement.setAttribute("data-maintenance", CCLS_MAINTENANCE.enabled ? "on" : "off");
}
async function refreshMaintenanceMode() {
  const isFrench = document.documentElement?.lang === "fr";
  if (typeof sb === "undefined" || !sb) return CCLS_MAINTENANCE;
  try {
    const { data, error } = await sb.from("ccls_maintenance_state").select("enabled,message,updated_at").eq("id", 1).maybeSingle();
    if (error) {
      CCLS_MAINTENANCE = { enabled: false, message: "", updated_at: null, unavailable: true };
    } else {
      CCLS_MAINTENANCE = { enabled: data?.enabled === true, message: String(data?.message || ""), updated_at: data?.updated_at || null };
    }
  } catch (_) {
    CCLS_MAINTENANCE = { enabled: false, message: "", updated_at: null, unavailable: true };
  }
  renderMaintenanceBanner();
  if (typeof window !== "undefined" && typeof window.setInterval === "function" && !window.__cclsMaintenancePoll) window.__cclsMaintenancePoll = window.setInterval(() => { if (document.visibilityState !== "hidden") refreshMaintenanceMode(); }, 45000);
  const status = typeof document !== "undefined" ? document.getElementById("maintenanceStatus") : null;
  const btn = typeof document !== "undefined" ? document.getElementById("maintenanceToggleBtn") : null;
  const msg = typeof document !== "undefined" ? document.getElementById("maintenanceMessage") : null;
  const isAdmin = !!ME && (String(ME.role || "").toLowerCase() === "admin" || (typeof ADMIN_ROLES !== "undefined" && ADMIN_ROLES.has(ME.role)));
  const panel = typeof document !== "undefined" ? document.getElementById("maintenanceAdminPanel") : null;
  if (panel) panel.hidden = !isAdmin;
  if (status) status.textContent = CCLS_MAINTENANCE.unavailable
    ? (isFrench ? "Mode maintenance indisponible : exécutez d'abord supabase-maintenance-preferences.sql." : "ميزة الصيانة غير جاهزة: نفّذ ملف supabase-maintenance-preferences.sql أولاً.")
    : CCLS_MAINTENANCE.enabled ? (isFrench ? "Maintenance active — les écritures sont bloquées au niveau de la base de données." : "الصيانة مفعّلة — جميع عمليات الكتابة محظورة على مستوى قاعدة البيانات.") : (isFrench ? "Le système fonctionne normalement." : "النظام يعمل بصورة طبيعية.");
  if (msg && !msg.value) msg.value = CCLS_MAINTENANCE.message || (isFrench
    ? "L'application est temporairement en maintenance. Vous pouvez consulter les données uniquement."
    : "التطبيق في وضع الصيانة مؤقتاً. يمكنك الاطلاع على البيانات فقط.");
  if (btn) {
    btn.disabled = !isAdmin || !!CCLS_MAINTENANCE.unavailable;
    btn.textContent = CCLS_MAINTENANCE.enabled
      ? (isFrench ? "Désactiver le mode maintenance" : "إيقاف وضع الصيانة")
      : (isFrench ? "Activer le mode maintenance" : "تفعيل وضع الصيانة");
    btn.className = CCLS_MAINTENANCE.enabled ? "p" : "f";
  }
  return CCLS_MAINTENANCE;
}
window.refreshMaintenanceMode = refreshMaintenanceMode;

function applyTheme(mode) {
  const m = mode === "light" || mode === "dark" ? mode : "auto";
  saveAppSettings({ theme: m });
  window.dispatchEvent(new CustomEvent("ccls:theme-change", { detail: m }));
}
applyVisualSettings();

const tbl = (h, rows) => rows.length
  ? `<table><thead><tr>${h.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.map(r => {
      const isObj = r && !Array.isArray(r) && Array.isArray(r.cells);
      const cells = isObj ? r.cells : r;
      const cls = isObj && r.className ? ` class="${esc(r.className)}"` : "";
      const rowIdAttr = isObj && r.rowId != null ? ` data-row-id="${esc(r.rowId)}"` : "";
      return `<tr${cls}${rowIdAttr}>${cells.map(c => `<td>${c}</td>`).join("")}</tr>`;
    }).join("")}</tbody></table>`
  : `<p class="empty-state">لا توجد بيانات مسجلة لعرضها حالياً.</p>`;

function getInvoiceDepletionInfo(inv) {
  const qty = Number(inv?.qty ?? 0);
  const remaining = Number(inv?.remaining ?? 0);
  if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(remaining) || remaining <= 0) {
    const pctZero = qty > 0 && Number.isFinite(remaining) ? Math.max(0, Number(((remaining / qty) * 100).toFixed(1))) : 0;
    return { isNearDepletion: false, level: "normal", remainingPct: pctZero, rowClass: "" };
  }
  const pct = (remaining / qty) * 100;
  let roundedPct = Number(pct.toFixed(1));
  if (pct < 5 && roundedPct >= 5) roundedPct = 4.9;
  if (pct > 0 && roundedPct <= 0) roundedPct = 0.1;
  if (pct < 2) {
    return {
      isNearDepletion: true,
      level: "critical",
      remainingPct: roundedPct,
      rowClass: "row-depleting row-depleting-critical"
    };
  }
  if (pct < 5) {
    return {
      isNearDepletion: true,
      level: "warning",
      remainingPct: roundedPct,
      rowClass: "row-depleting row-depleting-soon"
    };
  }
  return {
    isNearDepletion: false,
    level: "normal",
    remainingPct: roundedPct,
    rowClass: ""
  };
}
window.getInvoiceDepletionInfo = getInvoiceDepletionInfo;

function playFeedbackTone(isErr) {
  try {
    if (!getAppSettings().soundFeedback) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = isErr ? 260 : 660;
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  } catch (_) {}
}

let tt;
function toast(m, bad) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = m;
  t.style.background = bad ? "var(--bad)" : "var(--tx)";
  t.style.display = "block";
  clearTimeout(tt);
  tt = setTimeout(() => t.style.display = "none", 3500);
  playFeedbackTone(!!bad);
}

async function loadProducts() {
  let { data, error } = await sb.from("products").select("id,name,bag_weight_kg,default_unit").order("name");
  if (error) {
    const basic = await sb.from("products").select("id,name").order("name");
    data = basic.data;
  } else if (Array.isArray(data)) {
    saveProductUnitsMap(data);
  }
  if ($("#pl")) $("#pl").innerHTML = (data || []).map(p => `<option value="${esc(p.name)}">`).join("");
  return data || [];
}
async function productId(name) {
  const clean = String(name || "").trim();
  if (!clean) throw new Error("يرجى إدخال اسم المنتج");
  const { data, error } = await sb.from("products").upsert({ name: clean }, { onConflict: "name" }).select("id").single();
  if (error) throw error;
  return data.id;
}
function csv(name, h, rows) {
  if (!hasBtnPerm("btn:csv")) return toast("ليس لديك صلاحية تصدير ملفات CSV", 1);
  const safeCell = v => {
    const s = String(v ?? "").replace(/\r?\n/g, " ");
    const neutralized = /^[=+\-@\t\r]/.test(s) && !/^-\d+(\.\d+)?$/.test(s) ? "'" + s : s;
    return '"' + neutralized.replace(/"/g, '""') + '"';
  };
  const t = "\ufeff" + [h, ...rows].map(r => r.map(safeCell).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([t], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}-${today()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ===== مشترك: الاتصال، الصلاحيات، الدخول، التنقل =====
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
// المناصب والصلاحيات تأتي من قاعدة البيانات (جداول roles و app_permissions و role_permissions)
const ROLES = {}, PERMS = {}, DEFAULTS = {}, PERM_PAGES = {};
let ADMIN_ROLES = new Set();

const RBAC_V2_MARKER = "rbac:v2";

// صلاحيات الصفحات الصريحة (يمكن تفعيل أو تعطيل كل صفحة للمستخدم)
const PAGE_PERMS = {
  "page:analytics": ["analytics.html", "لوحة التحكم التحليلية"],
  "page:reception": ["reception.html", "1. استقبال الملفات"],
  "page:index": ["index.html", "2. الفواتير والوارد"],
  "page:bons": ["bons.html", "3. أذون الخروج"],
  "page:gate": ["gate.html", "بوابة أعوان الأمن (QR)"],
  "page:warehouse": ["warehouse.html", "4. تسيير المخزن"],
  "page:crops": ["crops.html", "5. إحصائيات الزراعات"],
  "page:users": ["users.html", "6. المستخدمون والصلاحيات"]
};

// صلاحيات التحكم في الأزرار والعمليات عبر كامل النظام
const BTN_PERMS = {
  "btn:create": "إضافة وحفظ بيانات جديدة",
  "btn:edit": "تعديل السجلات والكميات",
  "btn:delete": "حذف السجلات",
  "btn:print": "طباعة الوثائق والتقارير",
  "btn:pdf": "تصدير ملفات PDF",
  "btn:csv": "تصدير جداول CSV / Excel",
  "btn:refresh": "تحديث وإعادة تحميل البيانات"
};

// صلاحيات متقدمة إضافية
const FEAT_PERMS = {
  "feat:financials": "عرض الأسعار والقيم المالية (دج)",
  "feat:settings_system": "تعديل إعدادات المؤسسة والمخزون والنسخ الاحتياطي",
  "feat:audit_view": "عرض سجل النشاط والتعديلات",
  "feat:gate_delete": "حذف سجل التحقق عند البوابة (المدير ورئيس مصلحة الأمن)"
};

const PAGES = [
  ["analytics.html", "لوحة التحكم", ["index.html", "warehouse.html", "crops.html", "reception.html", "bons.html"]],
  ["reception.html", "1. استقبال الملفات", ["index.html", "reception.html"]],
  ["index.html", "2. الفواتير والوارد", ["index.html"]],
  ["bons.html", "3. أذون الخروج", ["index.html", "warehouse.html", "bons.html"]],
  ["gate.html", "بوابة الأمن (QR)", ["bons.html", "pickup", "log", "invoices"]],
  ["warehouse.html", "4. تسيير المخزن", ["warehouse.html"]],
  ["crops.html", "5. إحصائيات الزراعات", ["index.html", "warehouse.html", "crops.html"]],
  ["users.html", "6. المستخدمون", ["users.html"]]
];
const COMMON_FRENCH_LABELS = {
  "لوحة التحكم": "Tableau de bord",
  "1. استقبال الملفات": "1. Réception des dossiers",
  "2. الفواتير والوارد": "2. Factures et réceptions",
  "3. أذون الخروج": "3. Bons de sortie",
  "بوابة الأمن (QR)": "Portail de sécurité (QR)",
  "بوابة أعوان الأمن (QR)": "Portail des agents de sécurité (QR)",
  "4. تسيير المخزن": "4. Gestion du stock",
  "5. إحصائيات الزراعات": "5. Statistiques des cultures",
  "6. المستخدمون": "6. Utilisateurs",
  "6. المستخدمون والصلاحيات": "6. Utilisateurs et autorisations",
  "الإعدادات": "Paramètres"
};
function uiLabel(arabicLabel) {
  return getAppSettings().language === "fr" ? (COMMON_FRENCH_LABELS[arabicLabel] || arabicLabel) : arabicLabel;
}

function allKnownPermCodes() {
  return [
    RBAC_V2_MARKER,
    ...Object.keys(PERMS),
    ...Object.keys(PAGE_PERMS),
    ...Object.keys(BTN_PERMS),
    ...Object.keys(FEAT_PERMS)
  ];
}

function isRbacV2(perms) {
  return Array.isArray(perms) && (
    perms.includes(RBAC_V2_MARKER) ||
    perms.some(x => typeof x === "string" && (x.startsWith("page:") || x.startsWith("btn:") || x.startsWith("feat:")))
  );
}

function legacyPageAccess(perms, pageFile) {
  const entry = PAGES.find(p => p[0] === pageFile);
  if (!entry) return false;
  return Object.keys(PERMS).some(k => perms.includes(k) && (PERM_PAGES[k] || []).some(pg => entry[2].includes(pg)));
}

function hasPageAccess(perms, pageFile) {
  if (!Array.isArray(perms) || !perms.length) return false;
  if (isRbacV2(perms)) {
    const entry = Object.entries(PAGE_PERMS).find(([, v]) => v[0] === pageFile);
    return entry ? perms.includes(entry[0]) : false;
  }
  return legacyPageAccess(perms, pageFile);
}

function expandLegacyPermsToV2(perms) {
  if (!Array.isArray(perms)) return [];
  if (isRbacV2(perms)) return [...new Set(perms)];
  const pages = Object.entries(PAGE_PERMS)
    .filter(([, [file]]) => legacyPageAccess(perms, file))
    .map(([code]) => code);
  const btns = perms.length ? Object.keys(BTN_PERMS) : [];
  const feats = perms.length ? Object.keys(FEAT_PERMS) : [];
  return [...new Set([RBAC_V2_MARKER, ...perms, ...pages, ...btns, ...feats])];
}

let ME = null;
let ME_PERMS = [];

function hasBtnPerm(code, perms = ME_PERMS) {
  if (ME && ADMIN_ROLES.has(ME.role)) return true;
  if (!Array.isArray(perms)) return false;
  if (!isRbacV2(perms)) return true;
  return perms.includes(code);
}

function hasFeatPerm(code, perms = ME_PERMS) {
  if (ME && ADMIN_ROLES.has(ME.role)) return true;
  if (!Array.isArray(perms)) return false;
  if (!isRbacV2(perms)) return true;
  return perms.includes(code);
}

function normalizeArRoleText(s) {
  return String(s || "")
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

function canDeleteGateLogs() {
  if (!ME) return false;
  if (ADMIN_ROLES.has(ME.role)) return true;
  const roleCode = String(ME.role || "").trim().toLowerCase();
  const allowedCodes = new Set([
    "admin",
    "director",
    "directeur",
    "manager",
    "general_manager",
    "dg",
    "mudir",
    "security_head",
    "security_chief",
    "chief_security",
    "chef_securite",
    "head_of_security",
    "security_manager",
    "responsable_securite"
  ]);
  if (allowedCodes.has(roleCode)) return true;

  const roleName = normalizeArRoleText(ROLES[ME.role] || "");
  if (
    roleName.includes("مدير") ||
    roleName.includes("directeur") ||
    (roleName.includes("رئيس") && roleName.includes("امن")) ||
    (roleName.includes("chef") && roleName.includes("securit")) ||
    (roleName.includes("responsable") && roleName.includes("securit"))
  ) {
    return true;
  }

  if (Array.isArray(ME_PERMS) && ME_PERMS.includes("feat:gate_delete")) {
    return true;
  }
  return false;
}

window.hasPageAccess = hasPageAccess;
window.hasBtnPerm = hasBtnPerm;
window.hasFeatPerm = hasFeatPerm;
window.canDeleteGateLogs = canDeleteGateLogs;
window.expandLegacyPermsToV2 = expandLegacyPermsToV2;
window.RBAC_V2_MARKER = RBAC_V2_MARKER;
window.PAGE_PERMS = PAGE_PERMS;
window.BTN_PERMS = BTN_PERMS;
window.FEAT_PERMS = FEAT_PERMS;

async function loadCatalog() {
  const [r, p, rp] = await Promise.all([
    sb.from("roles").select("*").order("sort_order").order("name"),
    sb.from("app_permissions").select("*").order("sort_order"),
    sb.from("role_permissions").select("*")]);
  const err = r.error || p.error || rp.error; if (err) throw err;
  [ROLES, PERMS, DEFAULTS, PERM_PAGES].forEach(o => { for (const k in o) delete o[k]; });
  ADMIN_ROLES = new Set();
  r.data.forEach(x => { ROLES[x.code] = x.name; DEFAULTS[x.code] = []; if (x.is_admin) ADMIN_ROLES.add(x.code); });
  p.data.forEach(x => { PERMS[x.code] = x.label; PERM_PAGES[x.code] = x.pages || []; });
  rp.data.forEach(x => { (DEFAULTS[x.role_code] ??= []).push(x.perm_code); });
  ADMIN_ROLES.forEach(c => DEFAULTS[c] = allKnownPermCodes());
}

// منصب مسؤول = كل الصلاحيات؛ قائمة في permissions = صلاحيات خاصة؛ غير ذلك = صلاحيات المنصب
const permsOf = p => !p || p.is_blocked === true ? [] :
  ADMIN_ROLES.has(p.role) ? allKnownPermCodes() :
  Array.isArray(p.permissions) ? p.permissions : DEFAULTS[p.role] || [];

function applyActionPermissions(root = document) {
  if (!ME) return;
  const isAdmin = ADMIN_ROLES.has(ME.role);
  const canCreate = isAdmin || hasBtnPerm("btn:create");
  const canEdit = isAdmin || hasBtnPerm("btn:edit");
  const canDelete = isAdmin || hasBtnPerm("btn:delete");
  const canPrint = isAdmin || hasBtnPerm("btn:print");
  const canPdf = isAdmin || hasBtnPerm("btn:pdf");
  const canCsv = isAdmin || hasBtnPerm("btn:csv");
  const canRefresh = isAdmin || hasBtnPerm("btn:refresh");
  const canSysSettings = isAdmin || hasFeatPerm("feat:settings_system");

  const toggleEls = (selector, allowed, disableOnly = false) => {
    root.querySelectorAll(selector).forEach(el => {
      if (el.closest("#account")) return;
      if (disableOnly) {
        el.disabled = !allowed;
        if (!allowed) el.title = "غير مصرح بالتعديل حسب صلاحيات حسابك";
      } else {
        el.hidden = !allowed;
        if ("disabled" in el) el.disabled = !allowed;
      }
    });
  };

  toggleEls("[data-del], [data-del-i], [data-del-p], [data-del-r], [data-del-inv], [data-del-log], [data-del-adj], [data-del-queue], [data-del-transfer], [data-del-driver], [data-del-note], [data-purge-bin], [data-act='del'], button.btn-danger:not(#gateStopCam):not(#stopCamBtn):not(#closeCardCamBtn):not(#pubStopCam):not(#clearCardPhotoBtn):not(#clearBonPhotoBtn):not(#denyGateExitBtn):not(#logUnknownBlockBtn):not([data-del-gate])", canDelete);
  toggleEls("[data-del-gate]", canDeleteGateLogs());
  toggleEls("[data-edit], [data-edit-i], [data-edit-p], [data-edit-r], [data-edit-inv], [data-edit-log], [data-edit-bon], [data-edit-adj], [data-edit-driver], [data-queue-status], [data-toggle-note], [data-visitor-exit], [data-toggle-incident], [data-toggle-watch]", canEdit);
  toggleEls("[data-restore-bin]", canEdit || canCreate);
  toggleEls("[data-revoke-session]", isAdmin);
  toggleEls("input[data-sup-idx]", canEdit, true);
  toggleEls("#wT button[data-id]:not([data-act='del']), #cT button[data-id]:not([data-act='del']), #pT button[data-id]", canEdit);

  toggleEls("#printDashBtn, #printDossiers, #doPrintBtn, #printBonBtn, #printEtatBtn, #printQueueBtn, #printGateReportBtn, [data-bon], [data-slip]", canPrint);
  toggleEls("#pdfDashBtn, #pdfDossiers, #pdfSlipBtn, #pdfBonBtn", canPdf);
  toggleEls("#exportCropCsv, #exportRemainingCsv, #exportMonthlyCsv, #exportYoYCsv, #xd, #xb, #xlow, #xi, #xl, #xc, #xAdj, #xQueue, #xTransfers, #xDrivers, #xVisitors, #xGateLog", canCsv);
  toggleEls("#dashRefresh, #gateRefreshBtn", canRefresh);

  // Create forms submit buttons (allow save if creating or currently in edit mode with edit permission)
  toggleEls("#addLine, .lookup-add-btn, #submitDossierBtn, #submitInvBtn, #submitPickupBtn, #submitReceiptBtn, #submitAdjBtn, #submitQueueBtn, #submitTransferBtn, #submitDriverBtn, #addStickyNoteBtn, #submitVisitorBtn, #submitIncidentBtn, #submitWatchBtn, #submitShiftBtn, #confirmGateExitBtn, #denyGateExitBtn, #fw button.p, #fc button.p, #fp2 button.p, #fBon button.p, #fu button.p, #fro button.p", canCreate);
  if (!canCreate && !canEdit) {
    toggleEls("#fi button.p, #fp button.p, #fr button.p, #fAdj button.p, #fqApp button.p, #fTransfer button.p, #fDriver button.p, #fVisitor button.p, #fIncident button.p, #fWatch button.p, #fShift button.p", false);
  }
  toggleEls("#fInvEdit button.p, #fLogEdit button.p", canEdit);
  toggleEls("#toggleQueueFeatureBtn, #toggleNotifyFeatureBtn", canSysSettings, true);

  // Explicit data-perm support
  root.querySelectorAll("[data-perm]").forEach(el => {
    const req = el.dataset.perm;
    if (!req) return;
    const allowed = isAdmin || (req.startsWith("feat:") ? hasFeatPerm(req) : hasBtnPerm(req));
    el.hidden = !allowed;
  });

  // System settings restriction inside #account
  const sysSec = $("#cfgSystemGuard");
  if (sysSec) {
    sysSec.querySelectorAll("input, select, button").forEach(el => {
      if (el.id === "cfgTheme" || el.closest('[data-cfg-pane="appearance"]')) return;
      el.disabled = !canSysSettings;
    });
    const sysNote = $("#cfgSysNote");
    if (sysNote) sysNote.hidden = canSysSettings;
  }
}
window.applyActionPermissions = applyActionPermissions;

const LOGIN_HTML = `<div id="login" class="box" hidden>
  <div class="login-brand">
    <img src="f761c70c-5eb3-4726-ab98-708bc5fb8c35.jfif" alt="شعار CCLS ADRAR" onerror="this.style.display='none'">
    <h2>تسيير مخزون الأسمدة</h2>
    <p>تعاونية الحبوب والبقول الجافة أدرار · CCLS ADRAR</p>
  </div>
  <form id="lf">
    <label>اسم المستخدم<input name="email" type="text" required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="مثال: admin"></label>
    <label>كلمة المرور<input name="password" type="password" required placeholder="••••••••"></label>
    <button class="p">دخول إلى النظام</button>
  </form>
</div>
`;

const ACCOUNT_HTML = `<section id="account" hidden>
  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--bd)">
    <div>
      <h2 style="margin:0;padding:0;border:0">مركز الإعدادات الاحترافي</h2>
      <span style="color:var(--mu);font-size:.83rem">تخصيص النظام، هوية المؤسسة، تنبيهات المخزون، الأمان، والنسخ الاحتياطي</span>
    </div>
    <span id="cfgVersionBadge" style="color:var(--mu);font-size:.82rem">الإصدار v${APP_VERSION}</span>
  </div>

  <div class="settings-tabs" id="cfgTabs" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px">
    <button type="button" class="f" data-cfg-tab="profile" aria-pressed="true">الحساب والأمان</button>
    <button type="button" class="f" data-cfg-tab="org" aria-pressed="false">المؤسسة والطباعة</button>
    <button type="button" class="f" data-cfg-tab="inventory" aria-pressed="false">المخزون والتنبيهات</button>
    <button type="button" class="f" data-cfg-tab="features" aria-pressed="false">المواعيد والإشعارات</button>
    <button type="button" class="f" data-cfg-tab="appearance" aria-pressed="false">المظهر والعرض</button>
    <button type="button" class="f" data-cfg-tab="backup" aria-pressed="false">النسخ الاحتياطي والنظام</button>
  </div>

  <div class="cfg-pane" data-cfg-pane="profile">
    <div class="info" id="cfgProfileSummary" style="margin-bottom:16px"></div>
    <h3>الأمان وكلمة المرور</h3>
    <form id="fa" style="margin-bottom:18px">
      <label>كلمة المرور الجديدة<input name="p1" id="cfgP1" type="password" minlength="6" required autocomplete="new-password"></label>
      <label>تأكيد كلمة المرور<input name="p2" id="cfgP2" type="password" minlength="6" required autocomplete="new-password"></label>
      <button class="p">حفظ كلمة المرور</button>
    </form>
    <div id="cfgPwStrength" style="font-size:.82rem;color:var(--mu);margin:-10px 0 18px"></div>
    <h3>القفل التلقائي للجلسة</h3>
    <form id="fSec">
      <label>تسجيل الخروج تلقائياً عند الخمول
        <select name="autoLogoutMin" id="cfgAutoLogout">
          <option value="0">معطّل (البقاء متصلاً)</option>
          <option value="15">بعد 15 دقيقة</option>
          <option value="30">بعد 30 دقيقة</option>
          <option value="60">بعد 60 دقيقة</option>
        </select>
      </label>
      <button class="p">حفظ إعداد الأمان</button>
    </form>
  </div>

  <div id="cfgSystemGuard">
    <div id="cfgSysNote" class="alert-warn" hidden>ليس لديك صلاحية تعديل إعدادات النظام والمؤسسة؛ يمكنك الاطلاع عليها فقط.</div>

    <div class="cfg-pane" data-cfg-pane="org" hidden>
      <h3>بيانات المؤسسة وهوية التقارير الرسمية</h3>
      <form id="fOrg">
        <label style="grid-column:1/-1">الاسم الرسمي للمؤسسة / التعاونية
          <input name="orgName" id="cfgOrgName" required>
        </label>
        <label>الولاية / الوحدة
          <input name="orgCity" id="cfgOrgCity">
        </label>
        <label>الموسم الفلاحي الافتراضي
          <input name="activeCampaign" id="cfgCampaign" placeholder="2026/2027">
        </label>
        <label style="grid-column:1/-1">تذييل التقارير والمطبوعات
          <input name="reportFooter" id="cfgReportFooter">
        </label>
        <label>اتجاه صفحات تقارير PDF الافتراضي
          <select name="printOrientation" id="cfgPrintOrientation">
            <option value="landscape">أفقي (Landscape A4)</option>
            <option value="portrait">عمودي (Portrait A4)</option>
          </select>
        </label>
        <label style="flex-direction:row;align-items:center;gap:8px;color:var(--tx);padding-top:18px">
          <input type="checkbox" name="printShowLogo" id="cfgShowLogo"> إظهار شعار التعاونية في التقارير المطبوعة
        </label>
        <button class="p">حفظ بيانات المؤسسة</button>
      </form>
    </div>

    <div class="cfg-pane" data-cfg-pane="inventory" hidden>
      <h3>حدود التنبيه وقواعد تسيير المخزون</h3>
      <form id="fs" style="margin-bottom:18px">
        <label>الحد الأدنى للمخزن (Threshold)<input name="threshold" id="cfgThreshold" type="number" step="any" min="0" required></label>
        <label>التنبيه قبل انتهاء الصلاحية (بالأيام)<input name="expiryAlertDays" id="cfgExpiryDays" type="number" min="1" max="365" required></label>
        <label>وحدة القياس الافتراضية
          <select name="unitLabel" id="cfgUnitLabel">
            <option value="قنطار">قنطار (QTX)</option>
            <option value="طن">طن (T)</option>
          </select>
        </label>
        <label style="flex-direction:row;align-items:center;gap:8px;color:var(--tx);padding-top:18px">
          <input type="checkbox" name="blockOverWithdraw" id="cfgBlockOver"> تنبيه ومنع تجاوز الرصيد عند التسليم
        </label>
        <button class="p">حفظ إعدادات المخزون</button>
        <button type="button" class="f" id="resetThreshold">الافتراضي (5)</button>
      </form>
    </div>

    <div class="cfg-pane" data-cfg-pane="features" hidden>
      <h3>نظام المواعيد وإشعارات الفلاحين (SMS / واتساب)</h3>
      <form id="fOps">
        <label style="flex-direction:row;align-items:center;gap:8px;color:var(--tx);grid-column:1/-1">
          <input type="checkbox" name="enableQueueAppointments" id="cfgEnableQueue"> تفعيل نظام المواعيد وأرقام الدور لتخفيف الازدحام أمام المخزن
        </label>
        <label style="flex-direction:row;align-items:center;gap:8px;color:var(--tx);grid-column:1/-1">
          <input type="checkbox" name="enableFarmerNotifications" id="cfgEnableNotify"> تفعيل إشعارات SMS أو واتساب للفلاح (عند جاهزية الفاتورة أو وصول الصنف)
        </label>
        <label>قناة الإرسال الافتراضية
          <select name="notifyChannelDefault" id="cfgNotifyChannel">
            <option value="whatsapp">واتساب (WhatsApp)</option>
            <option value="sms">رسالة نصية (SMS)</option>
          </select>
        </label>
        <label style="grid-column:1/-1">قالب رسالة جاهزية الفاتورة
          <input name="notifyTplInvoice" id="cfgTplInvoice">
        </label>
        <label style="grid-column:1/-1">قالب رسالة وصول الصنف للمخزن
          <input name="notifyTplArrival" id="cfgTplArrival">
        </label>
        <label style="grid-column:1/-1">قالب رسالة الموعد ورقم الدور
          <input name="notifyTplQueue" id="cfgTplQueue">
        </label>
        <button class="p">حفظ إعدادات المزايا التشغيلية</button>
      </form>
    </div>

    <div class="cfg-pane" data-cfg-pane="appearance" hidden>
      <h3>المظهر، الجداول، وتنسيق الأرقام</h3>
      <form id="ft">
        <label>وضع العرض
          <select name="theme" id="cfgTheme">
            <option value="auto">تلقائي (حسب إعدادات الجهاز)</option>
            <option value="light">الوضع الفاتح</option>
            <option value="dark">الوضع الداكن</option>
          </select>
        </label>
        <label>السمة اللونية
          <select name="palette" id="cfgPalette"><option value="agricultural">أخضر زراعي</option><option value="official">أزرق رسمي</option><option value="calm">رمادي هادئ</option></select>
        </label>
        <div style="display:flex;gap:8px;align-items:end;flex-wrap:wrap">
          <button type="button" class="f" id="cfgPaletteCancel">إلغاء المعاينة واستعادة المحفوظ</button>
        </div>
        <label>كثافة الجداول والواجهات
          <select name="density" id="cfgDensity">
            <option value="comfortable">مريح (قياسي)</option>
            <option value="compact">مضغوط (لعرض بيانات أكثر)</option>
          </select>
        </label>
        <label>تنسيق المنطقة للأرقام
          <select name="numberLocale" id="cfgNumLocale"><option value="fr-FR">فرنسي (1 250,5)</option><option value="ar-DZ">عربي الجزائر</option></select>
        </label>
        <label>لغة الواجهة<select name="language" id="cfgLanguage"><option value="ar">العربية (RTL)</option><option value="fr">Français (LTR)</option></select></label>
        <label>حجم الخط<select name="fontScale" id="cfgFontScale"><option value="normal">عادي</option><option value="large">كبير</option><option value="xlarge">كبير جداً</option></select></label>
        <label>شكل الأرقام<select name="digitStyle" id="cfgDigitStyle"><option value="western">غربية 123</option><option value="arabic">هندية ١٢٣</option></select></label>
        <label>التقويم<select name="calendarType" id="cfgCalendarType"><option value="gregorian">ميلادي</option><option value="hijri">هجري أم القرى</option><option value="both">ميلادي وهجري</option></select></label>
        <label>صيغة التاريخ<select name="dateFormat" id="cfgDateFormat"><option value="DD/MM/YYYY">يوم/شهر/سنة</option><option value="DD-MM-YYYY">يوم-شهر-سنة</option><option value="YYYY-MM-DD">سنة-شهر-يوم (ISO)</option></select></label>
        <label>عدد الخانات العشرية
          <select name="decimals" id="cfgDecimals">
            <option value="0">بدون كسور (0)</option>
            <option value="1">خانة واحدة (0.0)</option>
            <option value="2">خانتان (0.00)</option>
          </select>
        </label>
        <label style="flex-direction:row;align-items:center;gap:8px;color:var(--tx);padding-top:18px">
          <input type="checkbox" name="soundFeedback" id="cfgSound"> تفعيل التنبيه الصوتي الخفيف عند الحفظ
        </label>
        <button class="p">حفظ تفضيلات العرض</button>
      </form>
    </div>

    <div class="cfg-pane" data-cfg-pane="backup" hidden>
      <h3>النسخ الاحتياطي، الاستعادة، وحالة النظام</h3>
      <div class="cards" id="cfgSysCards" style="margin-bottom:14px"></div>
      <section class="card" id="maintenanceAdminPanel" style="margin-bottom:14px;padding:14px"><h3>وضع الصيانة العام (قراءة فقط)</h3>
        <p id="maintenanceStatus" class="info">جارٍ التحقق من حالة الصيانة...</p>
        <label>رسالة الصيانة للمستخدمين<textarea id="maintenanceMessage" rows="2" maxlength="500" placeholder="التطبيق في وضع الصيانة مؤقتاً. يمكنك الاطلاع على البيانات فقط."></textarea></label>
        <button type="button" class="f" id="maintenanceToggleBtn">تحميل حالة الصيانة</button>
        <small>تتطلب هذه الميزة تثبيت ملف supabase-maintenance-preferences.sql. الحماية النهائية داخل قاعدة البيانات.</small>
      </section>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px">
        <button type="button" class="p" id="backupExportBtn">تصدير نسخة احتياطية JSON</button>
        <label class="f" style="display:inline-flex;flex-direction:row;align-items:center;gap:6px;margin:0;cursor:pointer;padding:9px 14px;border:1px solid var(--bd);border-radius:8px;background:var(--card);color:var(--tx);min-height:42px">
          <span>استيراد نسخة احتياطية JSON</span>
          <input type="file" id="backupImportInput" accept="application/json,.json" hidden>
        </label>
        <button type="button" class="f" id="testConnBtn">فحص الاتصال بقاعدة البيانات</button>
        <button type="button" class="f" id="clearCacheBtn">تنظيف الذاكرة المؤقتة المحلية</button>
        <button type="button" class="f btn-danger" id="resetAllSettingsBtn">استعادة كل الإعدادات الافتراضية</button>
      </div>
      <div id="cfgDiagMsg" class="info" hidden></div>
    </div>
  </div>
</section>`;

function lockForms() {
  document.querySelectorAll("form").forEach(f => {
    const h = f.onsubmit; if (!h) return;
    f.onsubmit = async e => {
      const b = f.querySelector("button.p");
      if (!b) return h.call(f, e);
      if (b.disabled) { e.preventDefault(); return; }
      const t = b.textContent; b.disabled = true; b.textContent = "جارٍ الحفظ...";
      try { await h.call(f, e); } finally { b.disabled = false; b.textContent = t; }
    };
  });
}

function setupIdleAutoLogout() {
  let idleTimer = null;
  const resetTimer = () => {
    clearTimeout(idleTimer);
    const mins = Number(getAppSettings().autoLogoutMin || 0);
    if (!ME || !mins || mins <= 0) return;
    idleTimer = setTimeout(async () => {
      toast("تم تسجيل الخروج تلقائياً بسبب الخمول", 1);
      await sb.auth.signOut();
    }, mins * 60 * 1000);
  };
  ["mousemove", "keydown", "click", "touchstart"].forEach(ev => {
    window.addEventListener(ev, resetTimer, { passive: true });
  });
  window.addEventListener("ccls:settings-change", resetTimer);
  resetTimer();
}

async function loadUserDisplayPreferences(userId) {
  const cacheKey = USER_PREFS_PREFIX + userId;
  let cached = {};
  try {
    const value = JSON.parse(localStorage.getItem(cacheKey) || "{}");
    if (value && typeof value === "object" && !Array.isArray(value)) cached = value;
  } catch (_) {}
  const { data, error } = await sb.from("user_preferences").select("preferences").eq("user_id", userId).maybeSingle();
  if (error) return { source: Object.keys(cached).length ? "local" : "defaults", synced: false, error: error.message || "" };
  const remote = data?.preferences && typeof data.preferences === "object" && !Array.isArray(data.preferences) ? data.preferences : {};
  const allowed = Object.fromEntries(PERSONAL_PREF_KEYS.filter(key => remote[key] !== undefined).map(key => [key, remote[key]]));
  if (Object.keys(allowed).length) {
    localStorage.setItem(cacheKey, JSON.stringify(allowed));
    return { source: "cloud", synced: true };
  }
  if (Object.keys(cached).length) {
    const personal = Object.fromEntries(PERSONAL_PREF_KEYS.filter(key => cached[key] !== undefined).map(key => [key, cached[key]]));
    const { error: writeError } = await sb.from("user_preferences").upsert({ user_id: userId, preferences: personal, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    return { source: "local", synced: !writeError, error: writeError?.message || "" };
  }
  localStorage.setItem(cacheKey, "{}");
  return { source: "defaults", synced: true };
}

function startApp({ page, tabs, ready }) {
  $("main").insertAdjacentHTML("afterbegin", LOGIN_HTML);
  $("#app").insertAdjacentHTML("beforeend", ACCOUNT_HTML);
  const nav = $("nav");
  let backdrop = $(".nav-backdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.className = "nav-backdrop";
    backdrop.hidden = true;
    document.body.appendChild(backdrop);
  }
  const syncHeaderHeight = () => {
    const h = $("header");
    if (h) document.documentElement.style.setProperty("--header-h", `${h.offsetHeight}px`);
  };
  syncHeaderHeight();
  if (typeof ResizeObserver !== "undefined" && $("header")) {
    new ResizeObserver(syncHeaderHeight).observe($("header"));
  }
  window.addEventListener("resize", syncHeaderHeight);

  const setNavOpen = openState => {
    nav.classList.toggle("open", openState);
    backdrop.hidden = !openState;
  };
  backdrop.onclick = () => setNavOpen(false);

  nav.innerHTML = tabs.map(t => `<button data-t="${t[0]}">${uiLabel(t[1])}</button>`).join("");
  const byKey = Object.fromEntries(tabs.map(t => [t[0], t]));

  function show(k) {
    if (k !== "account" && !byKey[k]) return;
    document.querySelectorAll("main section").forEach(s => s.hidden = true);
    (k === "account" ? ["account"] : byKey[k][2]).forEach(id => { const el = $("#" + id); if (el) el.hidden = false; });
    nav.querySelectorAll("button").forEach(b => b.setAttribute("aria-current", b.dataset.t === k));
    setNavOpen(false);
    if (k !== "account") {
      if ($("#pl")) loadProducts();
      byKey[k][3]();
    } else {
      syncSettingsUI();
    }
    requestAnimationFrame(() => applyActionPermissions());
  }
  nav.querySelectorAll("button").forEach(b => b.onclick = () => show(b.dataset.t));
  window.showAppTab = show;
  $("#menu").onclick = () => setNavOpen(!nav.classList.contains("open"));

  // Auto-apply button permissions whenever tables or UI dynamically re-render
  let permRaf = 0;
  if (typeof MutationObserver !== "undefined" && $("#app")) {
    const obs = new MutationObserver(() => {
      if (permRaf) cancelAnimationFrame(permRaf);
      permRaf = requestAnimationFrame(() => applyActionPermissions($("#app")));
    });
    obs.observe($("#app"), { childList: true, subtree: true });
  }

  $("#lf").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    let user = f.get("email").trim().toLowerCase();
    if (!user.includes("@")) user += "@" + EMAIL_DOMAIN;
    const { error } = await sb.auth.signInWithPassword({ email: user, password: f.get("password") });
    if (error) toast("تعذّر الدخول: " + error.message, 1);
  };
  $("#out").onclick = async () => {
    await syncUserSessionHeartbeat("ended");
    stopSessionMonitor();
    try { if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(SESSION_KEY_STORE); } catch (_) {}
    sb.auth.signOut();
  };

  // Settings tab switching
  $("#cfgTabs").onclick = e => {
    const btn = e.target.closest("[data-cfg-tab]");
    if (!btn) return;
    const target = btn.dataset.cfgTab;
    $("#cfgTabs").querySelectorAll("[data-cfg-tab]").forEach(b => b.setAttribute("aria-pressed", b.dataset.cfgTab === target));
    document.querySelectorAll("#account .cfg-pane").forEach(p => {
      p.hidden = p.dataset.cfgPane !== target;
    });
    if (target === "backup") refreshSystemDiagCards();
  };


  const maintenanceToggle = $("#maintenanceToggleBtn");
  if (maintenanceToggle) maintenanceToggle.onclick = async () => {
    if (!ME || !(String(ME.role || "").toLowerCase() === "admin" || ADMIN_ROLES.has(ME.role))) return toast("هذه العملية متاحة للمدير فقط", 1);
    const nextEnabled = !CCLS_MAINTENANCE.enabled;
    const message = ($("#maintenanceMessage")?.value || "").trim().slice(0, 500);
    if (nextEnabled) {
      const ok = await confirmAction({ title: "تفعيل وضع الصيانة", message: "سيتم منع جميع عمليات الإضافة والتعديل والحذف على مستوى قاعدة البيانات مع إبقاء القراءة متاحة. هل تريد المتابعة؟", confirmLabel: "تفعيل الصيانة", danger: true });
      if (!ok) return;
    } else {
      const ok = await confirmAction({ title: "إيقاف وضع الصيانة", message: "سيُسمح للمستخدمين بإجراء التعديلات مجدداً. تأكد من انتهاء أعمال SQL والتحقق من سلامة البيانات.", confirmLabel: "إيقاف الصيانة" });
      if (!ok) return;
    }
    maintenanceToggle.disabled = true;
    try {
      const { data, error } = await sb.rpc("set_ccls_maintenance", { p_enabled: nextEnabled, p_message: message || "التطبيق في وضع الصيانة مؤقتاً. يمكنك الاطلاع على البيانات فقط." });
      if (error) throw error;
      await refreshMaintenanceMode();
      toast(nextEnabled ? "تم تفعيل وضع الصيانة" : "تم إيقاف وضع الصيانة");
    } catch (err) {
      toast("تعذر تغيير وضع الصيانة: " + (err?.message || "خطأ غير معروف"), 1);
    } finally {
      maintenanceToggle.disabled = false;
    }
  };

  function refreshSystemDiagCards() {
    let bytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (k.startsWith("ccls_")) bytes += (k.length + (localStorage.getItem(k) || "").length) * 2;
      }
    } catch (_) {}
    const kb = (bytes / 1024).toFixed(1);
    const online = navigator.onLine ? "متصل بالشبكة" : "غير متصل";
    $("#cfgSysCards").innerHTML = [
      ["إصدار النظام", `v${APP_VERSION}`],
      ["حالة الاتصال", online],
      ["البيانات المحلية", `${kb} KB`],
      ["الموسم النشط", getAppSettings().activeCampaign || "2026/2027"]
    ].map(([l, v]) => `<div class="card"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("");
  }

  function syncSettingsUI() {
    const s = getAppSettings();
    const french = s.language === "fr";
    const cfgLabels = french
      ? { profile: "Compte et sécurité", org: "Organisation et impression", inventory: "Stock et alertes", features: "Rendez-vous et notifications", appearance: "Apparence et affichage", backup: "Sauvegarde et système" }
      : { profile: "الحساب والأمان", org: "المؤسسة والطباعة", inventory: "المخزون والتنبيهات", features: "المواعيد والإشعارات", appearance: "المظهر والعرض", backup: "النسخ الاحتياطي والنظام" };
    $("#cfgTabs").querySelectorAll("[data-cfg-tab]").forEach(btn => { btn.textContent = cfgLabels[btn.dataset.cfgTab] || btn.textContent; });
    const appearanceLabels = {
      cfgTheme: french ? "Mode d'affichage" : "وضع العرض",
      cfgPalette: french ? "Palette de couleurs" : "السمة اللونية",
      cfgDensity: french ? "Densité des tableaux et interfaces" : "كثافة الجداول والواجهات",
      cfgNumLocale: french ? "Format régional des nombres" : "تنسيق المنطقة للأرقام",
      cfgLanguage: french ? "Langue de l'interface" : "لغة الواجهة",
      cfgFontScale: french ? "Taille du texte" : "حجم الخط",
      cfgDigitStyle: french ? "Style des chiffres" : "شكل الأرقام",
      cfgCalendarType: french ? "Calendrier" : "التقويم",
      cfgDateFormat: french ? "Format de date" : "صيغة التاريخ"
    };
    Object.entries(appearanceLabels).forEach(([id, label]) => {
      const el = $("#" + id);
      if (el?.closest("label")?.firstChild) el.closest("label").firstChild.textContent = label + " ";
    });
    const optionLabels = french
      ? { cfgTheme: ["Automatique (selon l'appareil)", "Clair", "Sombre"], cfgPalette: ["Vert agricole", "Bleu officiel", "Gris doux"], cfgDensity: ["Confortable (standard)", "Compact"], cfgFontScale: ["Normal", "Grand", "Très grand"], cfgDigitStyle: ["Occidentaux 123", "Arabo-indiens ١٢٣"], cfgCalendarType: ["Grégorien", "Hégirien (Oumm al-Qura)", "Les deux"], cfgDateFormat: ["JJ/MM/AAAA", "JJ-MM-AAAA", "AAAA-MM-JJ (ISO)"], cfgNumLocale: ["Français (1 250,5)", "Arabe - Algérie"] }
      : { cfgTheme: ["تلقائي (حسب إعدادات الجهاز)", "الوضع الفاتح", "الوضع الداكن"], cfgPalette: ["أخضر زراعي", "أزرق رسمي", "رمادي هادئ"], cfgDensity: ["مريح (قياسي)", "مضغوط (لعرض بيانات أكثر)"], cfgFontScale: ["عادي", "كبير", "كبير جداً"], cfgDigitStyle: ["غربية 123", "هندية ١٢٣"], cfgCalendarType: ["ميلادي", "هجري أم القرى", "ميلادي وهجري"], cfgDateFormat: ["يوم/شهر/سنة", "يوم-شهر-سنة", "سنة-شهر-يوم (ISO)"], cfgNumLocale: ["فرنسي (1 250,5)", "عربي الجزائر"] };
    Object.entries(optionLabels).forEach(([id, labels]) => {
      const el = $("#" + id);
      if (el) [...el.options].forEach((option, index) => { if (labels[index]) option.textContent = labels[index]; });
    });
    $("#pwb").textContent = uiLabel("الإعدادات");
    $("#cfgThreshold").value = s.threshold;
    $("#cfgExpiryDays").value = s.expiryAlertDays;
    $("#cfgUnitLabel").value = s.unitLabel;
    $("#cfgBlockOver").checked = !!s.blockOverWithdraw;

    if ($("#cfgEnableQueue")) $("#cfgEnableQueue").checked = !!s.enableQueueAppointments;
    if ($("#cfgEnableNotify")) $("#cfgEnableNotify").checked = !!s.enableFarmerNotifications;
    if ($("#cfgNotifyChannel")) $("#cfgNotifyChannel").value = s.notifyChannelDefault || "whatsapp";
    if ($("#cfgTplInvoice")) $("#cfgTplInvoice").value = s.notifyTplInvoice || "";
    if ($("#cfgTplArrival")) $("#cfgTplArrival").value = s.notifyTplArrival || "";
    if ($("#cfgTplQueue")) $("#cfgTplQueue").value = s.notifyTplQueue || "";

    $("#cfgTheme").value = s.theme;
    $("#cfgPalette").value = s.palette || "agricultural";
    $("#cfgDensity").value = s.density;
    $("#cfgNumLocale").value = s.numberLocale;
    $("#cfgLanguage").value = s.language;
    $("#cfgFontScale").value = s.fontScale;
    $("#cfgDigitStyle").value = s.digitStyle;
    $("#cfgCalendarType").value = s.calendarType;
    $("#cfgDateFormat").value = s.dateFormat;
    $("#cfgDecimals").value = String(s.decimals);
    $("#cfgSound").checked = !!s.soundFeedback;

    $("#cfgOrgName").value = s.orgName;
    $("#cfgOrgCity").value = s.orgCity;
    $("#cfgCampaign").value = s.activeCampaign;
    $("#cfgReportFooter").value = s.reportFooter;
    $("#cfgPrintOrientation").value = s.printOrientation;
    $("#cfgShowLogo").checked = !!s.printShowLogo;
    $("#cfgAutoLogout").value = String(s.autoLogoutMin || 0);

    const allowedPages = PAGES.filter(p => hasPageAccess(ME_PERMS, p[0])).map(p => p[1]);
    $("#cfgProfileSummary").innerHTML = `
      <div><strong>المستخدم:</strong> ${esc(ME?.full_name || "-")} (<small>${esc((ME?.email || "").split("@")[0] || "-")}</small>)</div>
      <div><strong>المنصب / الدور:</strong> ${esc(ROLES[ME?.role] || ME?.role || "-")}</div>
      <div><strong>الصفحات المفعَّلة (${allowedPages.length}):</strong> ${allowedPages.length ? esc(allowedPages.join(" · ")) : "لا توجد"}</div>
    `;
    refreshSystemDiagCards();
    applyActionPermissions();
  }

  $("#pwb").textContent = uiLabel("الإعدادات");
  $("#pwb").onclick = () => {
    syncSettingsUI();
    show("account");
  };

  $("#cfgP1").oninput = e => {
    const val = e.target.value || "";
    const meter = $("#cfgPwStrength");
    if (!val) { meter.textContent = ""; return; }
    let score = 0;
    if (val.length >= 6) score++;
    if (val.length >= 10) score++;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
    if (/\d/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const label = score <= 2 ? "ضعيفة — يُفضّل إضافة أرقام وحروف كبيرة" : score <= 3 ? "متوسطة" : "قوية";
    meter.textContent = `قوة كلمة المرور: ${label}`;
    meter.style.color = score <= 2 ? "var(--bad)" : score <= 3 ? "var(--ac)" : "var(--pr)";
  };

  const originalPalette = () => getAppSettings().palette || "agricultural";
  let paletteBeforePreview = originalPalette();
  $("#cfgPalette").onfocus = () => { paletteBeforePreview = originalPalette(); };
  $("#cfgPalette").onchange = e => {
    document.documentElement.setAttribute("data-palette", e.target.value);
  };
  $("#cfgPaletteCancel").onclick = () => {
    const saved = originalPalette();
    $("#cfgPalette").value = saved;
    document.documentElement.setAttribute("data-palette", saved);
    toast("تم إلغاء المعاينة واستعادة السمة المحفوظة");
  };
  $("#cfgTheme").onchange = e => {
    const m = e.target.value === "light" || e.target.value === "dark" ? e.target.value : "auto";
    if (m === "auto") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", m);
  };
  $("#ft").onsubmit = async e => {
    e.preventDefault();
    saveAppSettings({
      theme: $("#cfgTheme").value,
      palette: $("#cfgPalette").value,
      density: $("#cfgDensity").value,
      numberLocale: $("#cfgNumLocale").value,
      language: $("#cfgLanguage").value,
      fontScale: $("#cfgFontScale").value,
      digitStyle: $("#cfgDigitStyle").value,
      calendarType: $("#cfgCalendarType").value,
      dateFormat: $("#cfgDateFormat").value,
      decimals: Number($("#cfgDecimals").value),
      soundFeedback: $("#cfgSound").checked
    });
    window.dispatchEvent(new CustomEvent("ccls:theme-change", { detail: $("#cfgTheme").value }));
    nav.querySelectorAll("button[data-t]").forEach(btn => { const tab = tabs.find(t => t[0] === btn.dataset.t); if (tab) btn.textContent = uiLabel(tab[1]); });
    $("#links").querySelectorAll("a.lk").forEach(link => { const pg = PAGES.find(p => p[0] === link.getAttribute("href")); if (pg) link.textContent = uiLabel(pg[1]); });
    syncSettingsUI();
    try {
      const syncResult = window.cclsPreferenceSync ? await window.cclsPreferenceSync : { ok: true };
      if (syncResult?.ok === false) throw new Error(syncResult.error || "فشلت المزامنة");
      toast("تم حفظ تفضيلاتك الشخصية ومزامنتها مع حسابك");
    } catch (_) {
      toast("حُفظت التفضيلات على هذا الجهاز، لكن تعذّرت مزامنتها مع الحساب. تحقق من اتصال قاعدة البيانات.", 1);
    }
  };

  $("#fOrg").onsubmit = async e => {
    e.preventDefault();
    if (!hasFeatPerm("feat:settings_system")) return toast("ليست لديك صلاحية تعديل إعدادات المؤسسة", 1);
    saveAppSettings({
      orgName: $("#cfgOrgName").value.trim() || DEFAULT_APP_SETTINGS.orgName,
      orgCity: $("#cfgOrgCity").value.trim() || "أدرار",
      activeCampaign: $("#cfgCampaign").value.trim() || "2026/2027",
      reportFooter: $("#cfgReportFooter").value.trim() || DEFAULT_APP_SETTINGS.reportFooter,
      printOrientation: $("#cfgPrintOrientation").value,
      printShowLogo: $("#cfgShowLogo").checked
    });
    toast("تم حفظ بيانات المؤسسة والطباعة");
  };

  $("#fs").onsubmit = async e => {
    e.preventDefault();
    if (!hasFeatPerm("feat:settings_system")) return toast("ليست لديك صلاحية تعديل إعدادات المخزون", 1);
    const val = Number($("#cfgThreshold").value);
    const expDays = Number($("#cfgExpiryDays").value);
    if (!Number.isFinite(val) || val < 0) return toast("أدخل قيمة صالحة للحد الأدنى", 1);
    if (!Number.isFinite(expDays) || expDays < 1) return toast("أدخل عدداً صالحاً لأيام التنبيه", 1);
    saveAppSettings({
      threshold: val,
      expiryAlertDays: expDays,
      unitLabel: $("#cfgUnitLabel").value,
      blockOverWithdraw: $("#cfgBlockOver").checked
    });
    window.dispatchEvent(new CustomEvent("ccls:threshold-change", { detail: val }));
    toast(`تم حفظ إعدادات المخزون (الحد الأدنى: ${n(val)} ${getAppSettings().unitLabel})`);
  };
  $("#resetThreshold").onclick = () => {
    if (!hasFeatPerm("feat:settings_system")) return toast("ليست لديك صلاحية تعديل إعدادات المخزون", 1);
    saveAppSettings({ threshold: DEFAULT_LOW_STOCK });
    $("#cfgThreshold").value = DEFAULT_LOW_STOCK;
    window.dispatchEvent(new CustomEvent("ccls:threshold-change", { detail: DEFAULT_LOW_STOCK }));
    toast(`تمت استعادة الحد الأدنى الافتراضي (${DEFAULT_LOW_STOCK})`);
  };

  if ($("#fOps")) {
    $("#fOps").onsubmit = async e => {
      e.preventDefault();
      if (!hasFeatPerm("feat:settings_system")) return toast("ليست لديك صلاحية تعديل إعدادات النظام", 1);
      saveAppSettings({
        enableQueueAppointments: $("#cfgEnableQueue").checked,
        enableFarmerNotifications: $("#cfgEnableNotify").checked,
        notifyChannelDefault: $("#cfgNotifyChannel").value,
        notifyTplInvoice: $("#cfgTplInvoice").value.trim() || DEFAULT_APP_SETTINGS.notifyTplInvoice,
        notifyTplArrival: $("#cfgTplArrival").value.trim() || DEFAULT_APP_SETTINGS.notifyTplArrival,
        notifyTplQueue: $("#cfgTplQueue").value.trim() || DEFAULT_APP_SETTINGS.notifyTplQueue
      });
      toast("تم حفظ إعدادات المواعيد وإشعارات الفلاحين");
    };
  }

  $("#fSec").onsubmit = async e => {
    e.preventDefault();
    saveAppSettings({ autoLogoutMin: Number($("#cfgAutoLogout").value || 0) });
    toast("تم حفظ إعداد القفل التلقائي للجلسة");
  };

  $("#fa").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), p = f.get("p1");
    if (p !== f.get("p2")) return toast("كلمتا المرور غير متطابقتين", 1);
    const { error } = await sb.auth.updateUser({ password: p });
    if (error) return toast(error.message, 1);
    toast("تم تغيير كلمة المرور");
    e.target.reset();
    $("#cfgPwStrength").textContent = "";
  };

  $("#backupExportBtn").onclick = () => {
    if (!hasFeatPerm("feat:settings_system")) return toast("ليست لديك صلاحية النسخ الاحتياطي", 1);
    const keys = [
      APP_SETTINGS_KEY, LOW_STOCK_KEY, THEME_KEY,
      "ccls_dossiers_2026_2027", "ccls_invoice_meta", "ccls_bons_2026_2027", "ccls_stock_in_expiry",
      "ccls_stock_adjustments_v1", "ccls_pickup_queue_v1", "ccls_farmer_notifications_v1",
      "ccls_warehouse_transfers_v1", "ccls_drivers_registry_v1", PRODUCT_LOSS_PCT_KEY, PRODUCT_UNITS_KEY, BON_PHOTOS_KEY,
      FARMER_CARD_PHOTOS_KEY, RECYCLE_BIN_KEY, INVOICE_NOTES_KEY,
      "ccls_gate_verifications_v1", "ccls_gate_visitors_v1", "ccls_gate_incidents_v1", "ccls_gate_watchlist_v1", "ccls_gate_shifts_v1"
    ];
    const data = {};
    keys.forEach(k => {
      try { const v = localStorage.getItem(k); if (v !== null) data[k] = v; } catch (_) {}
    });
    const payload = { app: "CCLS ADRAR", version: APP_VERSION, exportedAt: new Date().toISOString(), data };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ccls-backup-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("تم تصدير النسخة الاحتياطية بنجاح");
  };

  $("#backupImportInput").onchange = async e => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!hasFeatPerm("feat:settings_system")) return toast("ليست لديك صلاحية استيراد النسخ الاحتياطية", 1);
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed.data !== "object") throw new Error("ملف النسخة الاحتياطية غير صالح");
      const allowedKeys = new Set([
        APP_SETTINGS_KEY, LOW_STOCK_KEY, THEME_KEY,
        "ccls_dossiers_2026_2027", "ccls_invoice_meta", "ccls_bons_2026_2027", "ccls_stock_in_expiry",
        "ccls_stock_adjustments_v1", "ccls_pickup_queue_v1", "ccls_farmer_notifications_v1",
        "ccls_warehouse_transfers_v1", "ccls_drivers_registry_v1", PRODUCT_LOSS_PCT_KEY, PRODUCT_UNITS_KEY, BON_PHOTOS_KEY,
        FARMER_CARD_PHOTOS_KEY, RECYCLE_BIN_KEY, INVOICE_NOTES_KEY,
        "ccls_gate_verifications_v1", "ccls_gate_visitors_v1", "ccls_gate_incidents_v1", "ccls_gate_watchlist_v1", "ccls_gate_shifts_v1"
      ]);
      Object.entries(parsed.data).forEach(([k, v]) => {
        if (allowedKeys.has(k) && typeof v === "string") localStorage.setItem(k, v);
      });
      applyVisualSettings();
      syncSettingsUI();
      toast("تمت استعادة النسخة الاحتياطية بنجاح");
    } catch (err) {
      toast(err?.message || "تعذّر قراءة ملف النسخة الاحتياطية", 1);
    }
  };

  $("#testConnBtn").onclick = async () => {
    const msgEl = $("#cfgDiagMsg");
    msgEl.hidden = false;
    msgEl.textContent = "جارٍ فحص الاتصال بقاعدة البيانات...";
    const t0 = performance.now();
    const { error } = await sb.from("warehouses").select("id").limit(1);
    const ms = Math.round(performance.now() - t0);
    if (error) {
      msgEl.style.color = "var(--bad)";
      msgEl.textContent = `فشل الاتصال: ${error.message}`;
    } else {
      msgEl.style.color = "var(--pr)";
      msgEl.textContent = `الاتصال سليم بقاعدة البيانات (زمن الاستجابة: ${ms} مللي ثانية)`;
    }
  };

  $("#clearCacheBtn").onclick = async () => {
    if (!hasFeatPerm("feat:settings_system")) return toast("ليست لديك صلاحية تنظيف الذاكرة المؤقتة", 1);
    const ok = await confirmAction({
      title: "تنظيف الذاكرة المؤقتة",
      message: "هل تريد حذف البيانات المخزنة مؤقتاً في هذا المتصفح (مع الإبقاء على تسجيل الدخول)؟",
      confirmLabel: "تنظيف الذاكرة",
      danger: true
    });
    if (!ok) return;
    [
      "ccls_dossiers_2026_2027", "ccls_invoice_meta", "ccls_bons_2026_2027", "ccls_stock_in_expiry",
      "ccls_stock_adjustments_v1", "ccls_pickup_queue_v1", "ccls_farmer_notifications_v1",
      "ccls_warehouse_transfers_v1", "ccls_drivers_registry_v1", PRODUCT_LOSS_PCT_KEY, PRODUCT_UNITS_KEY, BON_PHOTOS_KEY,
      FARMER_CARD_PHOTOS_KEY, RECYCLE_BIN_KEY, INVOICE_NOTES_KEY,
      "ccls_gate_verifications_v1", "ccls_gate_visitors_v1", "ccls_gate_incidents_v1", "ccls_gate_watchlist_v1", "ccls_gate_shifts_v1"
    ].forEach(k => {
      try { localStorage.removeItem(k); } catch (_) {}
    });
    refreshSystemDiagCards();
    toast("تم تنظيف الذاكرة المؤقتة بنجاح");
  };

  $("#resetAllSettingsBtn").onclick = async () => {
    if (!hasFeatPerm("feat:settings_system")) return toast("ليست لديك صلاحية استعادة الإعدادات", 1);
    const ok = await confirmAction({
      title: "استعادة الإعدادات الافتراضية",
      message: "استعادة جميع إعدادات النظام والمظهر إلى القيم الافتراضية؟",
      confirmLabel: "استعادة الافتراضي",
      danger: true
    });
    if (!ok) return;
    resetAppSettings();
    syncSettingsUI();
    toast("تمت استعادة الإعدادات الافتراضية");
  };

  setupIdleAutoLogout();

  async function enter(s) {
    try { await loadCatalog(); } catch (x) { $("#app").hidden = true; $("#cfg").textContent = "تعذّر تحميل المناصب والصلاحيات: " + x.message + " (نفّذ supabase-setup.sql)"; $("#cfg").hidden = false; return; }
    const { data: me } = await sb.from("profiles").select("*").eq("user_id", s.user.id).maybeSingle();
    ME = me ? { ...me, id: s.user.id, email: me.email || s.user.email } : { id: s.user.id, email: s.user.email };
    APP_PREF_USER_ID = s.user.id;
    try {
      window.cclsPreferenceLoad = await loadUserDisplayPreferences(s.user.id);
    } catch (prefLoadError) {
      window.cclsPreferenceLoad = { source: "local-or-defaults", synced: false, error: prefLoadError?.message || "" };
    }
    applyVisualSettings(getAppSettings());
    await refreshMaintenanceMode();
    const P = permsOf(me);
    ME_PERMS = P;
    const currentPageFile = page + ".html";
    const pageAllowed = hasPageAccess(P, currentPageFile);
    const tabMatched = tabs.filter(t => P.includes(t[0]) || (Array.isArray(t[4]) ? t[4].some(x => P.includes(x)) : t[4] && P.includes(t[4])));
    const ok = pageAllowed ? (tabMatched.length ? tabMatched : (isRbacV2(P) ? tabs : [])) : [];

    $("#who").textContent = me ? `${me.full_name} - ${ROLES[me.role] || me.role || ""}` : "";
    $("#links").innerHTML = PAGES.filter(p => hasPageAccess(P, p[0]))
      .map(p => `<a class="lk" href="${p[0]}"${p[0] === currentPageFile ? ' aria-current="page"' : ""}>${uiLabel(p[1])}</a>`).join("");
    nav.querySelectorAll("button").forEach(b => b.hidden = !ok.some(t => t[0] === b.dataset.t));
    if (!ok.length) {
      const allowedList = PAGES.filter(p => hasPageAccess(P, p[0]));
      if (me?.is_blocked !== true && allowedList.length === 1 && allowedList[0][0] !== currentPageFile && typeof window !== "undefined" && window.location) {
        window.location.replace(allowedList[0][0]);
        return;
      }
      $("#app").hidden = true;
      $("#cfg").textContent = me?.is_blocked === true
        ? "تم تعليق هذا الحساب من قِبل مسؤول النظام. يرجى مراجعة الإدارة."
        : (P.length ? "ليست لديك صلاحية على هذه الصفحة. استعمل الروابط في أعلى الصفحة." : "حسابك لا يملك صلاحية بعد. راجع مسؤول النظام لتعيين دورك.");
      $("#cfg").hidden = false; return;
    }
    $("#cfg").hidden = true;
    startSessionMonitor();
    if (ready) ready();
    show(ok[0][0]);
    requestAnimationFrame(() => {
      syncHeaderHeight();
      applyActionPermissions();
    });
  }
  sb.auth.onAuthStateChange((_, s) => {
    $("#login").hidden = !!s; $("#app").hidden = !s; $("#out").hidden = !s; $("#pwb").hidden = !s;
    $("#menu").classList.toggle("on", !!s);
    if (!s) {
      stopSessionMonitor();
      ME = null; ME_PERMS = []; APP_PREF_USER_ID = null;
      $("#who").textContent = ""; $("#links").innerHTML = ""; $("#cfg").hidden = true; setNavOpen(false);
      requestAnimationFrame(syncHeaderHeight);
      return;
    }
    setTimeout(() => enter(s), 0);
  });
  lockForms();
}

(function initStandaloneBonQr() {
  if (typeof window === "undefined") return;

  function buildBonQrPayloadFallback(bonNo) {
    const clean = String(bonNo || "").trim();
    if (!clean) return "";
    if (window.location && /^https?:$/i.test(window.location.protocol)) {
      try {
        const base = window.location.href || window.location.origin;
        const target = new URL("verify.html", base);
        target.searchParams.set("bon", clean);
        return target.toString();
      } catch (_) {
        return `${window.location.origin}/verify.html?bon=${encodeURIComponent(clean)}`;
      }
    }
    return `BON:${clean}`;
  }

  function extractBonNoFromScanFallback(raw) {
    const text = String(raw ?? "").trim();
    if (!text || text.length > 512) return "";
    if (/^https?:\/\//i.test(text) || text.includes("verify=") || text.includes("bon=")) {
      try {
        const parsed = new URL(text.startsWith("http") ? text : `https://local.invalid/${text.replace(/^\/+/, "")}`);
        const candidate = parsed.searchParams.get("verify") || parsed.searchParams.get("bon") || parsed.searchParams.get("bon_no");
        if (candidate) return candidate.trim();
      } catch (_) {
        const m = text.match(/[?&](?:verify|bon|bon_no)=([^&#]+)/i);
        if (m?.[1]) {
          try { return decodeURIComponent(m[1]).trim(); } catch (_) { return m[1].trim(); }
        }
      }
    }
    if (text.startsWith("{") && text.endsWith("}")) {
      try {
        const obj = JSON.parse(text);
        const val = obj?.bon_no ?? obj?.bon ?? obj?.verify ?? obj?.id;
        if (val !== undefined && val !== null) return String(val).trim();
      } catch (_) {}
    }
    const prefixMatch = text.match(/^(?:CCLS[-_])?BON\s*[:#-]\s*([^\s|;]+)/i);
    if (prefixMatch?.[1]) return prefixMatch[1].trim();
    return text;
  }

  // Pure-JS ISO/IEC 18004 QR encoder (Byte mode, ECC M, Versions 1..10)
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  }
  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }
  function rsGenPoly(deg) {
    let p = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(p.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < p.length; j++) {
        next[j] ^= p[j];
        next[j + 1] ^= gfMul(p[j], factor);
      }
      p = next;
    }
    return p;
  }
  function rsEncode(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // [version, dataCW, ecPerBlock, blocks, alignCoords]
  const QR_SPEC_M = [
    null,
    [1, 16, 10, 1, []],
    [2, 28, 16, 1, [6, 18]],
    [3, 44, 26, 1, [6, 22]],
    [4, 64, 18, 2, [6, 26]],
    [5, 86, 24, 2, [6, 30]],
    [6, 108, 16, 4, [6, 34]],
    [7, 124, 18, 4, [6, 22, 38]],
    [8, 154, 22, 4, [6, 24, 42]],
    [9, 182, 22, 5, [6, 26, 46]],
    [10, 216, 26, 5, [6, 28, 50]],
  ];

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") return Array.from(new TextEncoder().encode(str));
    const bin = unescape(encodeURIComponent(str));
    const out = new Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function bchFormatInfo(maskId) {
    // ECC M = 00 -> 5-bit data = (0 << 3) | maskId
    let d = maskId << 10;
    const g = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((d >> i) & 1) d ^= g << (i - 10);
    }
    return ((maskId << 10) | d) ^ 0x5412;
  }

  function bchVersionInfo(ver) {
    let d = ver << 12;
    const g = 0x1f25;
    for (let i = 17; i >= 12; i--) {
      if ((d >> i) & 1) d ^= g << (i - 12);
    }
    return (ver << 12) | d;
  }

  function maskFn(maskId, r, c) {
    switch (maskId) {
      case 0: return ((r + c) & 1) === 0;
      case 1: return (r & 1) === 0;
      case 2: return (c % 3) === 0;
      case 3: return ((r + c) % 3) === 0;
      case 4: return (((r >> 1) + Math.floor(c / 3)) & 1) === 0;
      case 5: return (((r * c) & 1) + ((r * c) % 3)) === 0;
      case 6: return ((((r * c) & 1) + ((r * c) % 3)) & 1) === 0;
      default: return ((((r + c) & 1) + ((r * c) % 3)) & 1) === 0;
    }
  }

  function penaltyScore(grid, size) {
    let score = 0;
    for (let r = 0; r < size; r++) {
      let runC = 1;
      let runR = 1;
      for (let c = 1; c < size; c++) {
        if (grid[r][c] === grid[r][c - 1]) {
          runC++;
          if (runC === 5) score += 3;
          else if (runC > 5) score += 1;
        } else runC = 1;
        if (grid[c][r] === grid[c - 1][r]) {
          runR++;
          if (runR === 5) score += 3;
          else if (runR > 5) score += 1;
        } else runR = 1;
      }
    }
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
      }
    }
    const p1 = "10111010000";
    const p2 = "00001011101";
    for (let r = 0; r < size; r++) {
      let rowS = "";
      let colS = "";
      for (let c = 0; c < size; c++) {
        rowS += grid[r][c] ? "1" : "0";
        colS += grid[c][r] ? "1" : "0";
      }
      for (let i = 0; i <= size - 11; i++) {
        const rs = rowS.slice(i, i + 11);
        const cs = colS.slice(i, i + 11);
        if (rs === p1 || rs === p2) score += 40;
        if (cs === p1 || cs === p2) score += 40;
      }
    }
    let dark = 0;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (grid[r][c]) dark++;
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function encodeQrMatrix(text) {
    const bytes = toUtf8Bytes(text);
    let spec = null;
    for (let v = 1; v <= 10; v++) {
      const s = QR_SPEC_M[v];
      const countBits = v >= 10 ? 16 : 8;
      const neededBits = 4 + countBits + bytes.length * 8;
      if (neededBits <= s[1] * 8) { spec = s; break; }
    }
    if (!spec) return null;
    const [ver, dataCW, ecPerBlock, numBlocks, alignCoords] = spec;
    const size = ver * 4 + 17;

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, ver >= 10 ? 16 : 8);
    for (const b of bytes) pushBits(b, 8);
    const maxBits = dataCW * 8;
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    let padToggle = 0;
    while (bits.length < maxBits) {
      pushBits(padToggle ? 0x11 : 0xec, 8);
      padToggle ^= 1;
    }

    const dataBytes = new Uint8Array(dataCW);
    for (let i = 0; i < dataCW; i++) {
      let byteVal = 0;
      for (let b = 0; b < 8; b++) byteVal = (byteVal << 1) | (bits[i * 8 + b] || 0);
      dataBytes[i] = byteVal;
    }

    const shortLen = Math.floor(dataCW / numBlocks);
    const longBlocks = dataCW % numBlocks;
    const shortBlocks = numBlocks - longBlocks;
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < numBlocks; i++) {
      const len = shortLen + (i >= shortBlocks ? 1 : 0);
      const blk = dataBytes.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecPerBlock));
    }

    const finalCW = [];
    const maxDataLen = shortLen + (longBlocks > 0 ? 1 : 0);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < numBlocks; b++) if (i < dataBlocks[b].length) finalCW.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) finalCW.push(ecBlocks[b][i]);
    }
    const streamBits = [];
    for (const cw of finalCW) {
      for (let i = 7; i >= 0; i--) streamBits.push((cw >> i) & 1);
    }

    const reserved = Array.from({ length: size }, () => new Uint8Array(size));
    const base = Array.from({ length: size }, () => new Uint8Array(size));
    const setFn = (r, c, val) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        reserved[r][c] = 1;
        base[r][c] = val ? 1 : 0;
      }
    };
    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          setFn(r, c, inBox && (inOuter || inInner));
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let i = 8; i < size - 8; i++) {
      setFn(6, i, (i & 1) === 0);
      setFn(i, 6, (i & 1) === 0);
    }
    setFn(size - 8, 8, 1);

    for (const ar of alignCoords) {
      for (const ac of alignCoords) {
        if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setFn(ar + dr, ac + dc, dark);
          }
        }
      }
    }

    // Reserve format areas
    for (let i = 0; i < 9; i++) {
      if (i !== 6) { reserved[8][i] = 1; reserved[i][8] = 1; }
    }
    for (let i = 0; i < 8; i++) {
      reserved[8][size - 1 - i] = 1;
      if (i < 7) reserved[size - 1 - i][8] = 1;
    }

    if (ver >= 7) {
      const vBits = bchVersionInfo(ver);
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >> i) & 1;
        const a = Math.floor(i / 3);
        const b = size - 11 + (i % 3);
        setFn(a, b, bit);
        setFn(b, a, bit);
      }
    }

    // Data placement
    let bitIdx = 0;
    let up = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const r = up ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!reserved[r][c]) {
            base[r][c] = bitIdx < streamBits.length ? streamBits[bitIdx++] : 0;
          }
        }
      }
      up = !up;
    }

    let bestGrid = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const g = base.map((row, r) => row.map((v, c) => (reserved[r][c] ? v : (maskFn(m, r, c) ? v ^ 1 : v))));
      const fmt = bchFormatInfo(m);
      for (let i = 0; i < 6; i++) {
        const bit = (fmt >> (14 - i)) & 1;
        g[8][i] = bit;
        g[size - 1 - i][8] = bit;
      }
      g[8][7] = (fmt >> 8) & 1;
      g[size - 7][8] = (fmt >> 8) & 1;
      g[8][8] = (fmt >> 7) & 1;
      g[8][size - 8] = (fmt >> 7) & 1;
      g[7][8] = (fmt >> 6) & 1;
      g[8][size - 7] = (fmt >> 6) & 1;
      for (let i = 0; i < 6; i++) {
        const bit = (fmt >> (5 - i)) & 1;
        g[5 - i][8] = bit;
        g[8][size - 6 + i] = bit;
      }
      const sc = penaltyScore(g, size);
      if (sc < bestScore) {
        bestScore = sc;
        bestGrid = g;
      }
    }
    return { grid: bestGrid, size };
  }

  function generateBonQrSvgFallback(bonNo) {
    const payload = (window.buildBonQrPayload || buildBonQrPayloadFallback)(bonNo);
    if (!payload) return "";
    let encoded = encodeQrMatrix(payload);
    if (!encoded) encoded = encodeQrMatrix("BON:" + String(bonNo || "").trim());
    if (!encoded || !encoded.grid) return "";
    const { grid, size } = encoded;
    const quiet = 2;
    const full = size + quiet * 2;
    const paths = [];
    for (let r = 0; r < size; r++) {
      let runStart = -1;
      for (let c = 0; c <= size; c++) {
        const dark = c < size && grid[r][c] === 1;
        if (dark && runStart < 0) runStart = c;
        else if (!dark && runStart >= 0) {
          paths.push(`M${runStart + quiet} ${r + quiet}h${c - runStart}v1h-${c - runStart}z`);
          runStart = -1;
        }
      }
    }
    return `<svg width="78" height="78" viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QR Code"><rect width="${full}" height="${full}" fill="#ffffff"/><path fill="#14221a" d="${paths.join("")}"/></svg>`;
  }

  let qrDetectorPromise = null;
  let qrDetectorCtor = null;
  let jsQrLoadPromise = null;

  async function getQrBarcodeDetector() {
    if (typeof window.BarcodeDetector !== "function") return null;
    if (!qrDetectorPromise || qrDetectorCtor !== window.BarcodeDetector) {
      qrDetectorCtor = window.BarcodeDetector;
      qrDetectorPromise = (async () => {
        try {
          if (typeof window.BarcodeDetector.getSupportedFormats === "function") {
            const fmts = await window.BarcodeDetector.getSupportedFormats();
            if (!Array.isArray(fmts) || !fmts.includes("qr_code")) return null;
          }
          return new window.BarcodeDetector({ formats: ["qr_code"] });
        } catch (_) {
          return null;
        }
      })();
    }
    return qrDetectorPromise;
  }

  function loadJsQrCdn() {
    if (typeof window.decodeQrFromImageData === "function" || typeof window.jsQR === "function") {
      return Promise.resolve(true);
    }
    if (jsQrLoadPromise) return jsQrLoadPromise;
    if (typeof document === "undefined" || !document.head) return Promise.resolve(false);
    jsQrLoadPromise = new Promise(resolve => {
      let settled = false;
      const done = ok => { if (!settled) { settled = true; resolve(ok); } };
      const timer = setTimeout(() => done(false), 6000);
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js";
      s.async = true;
      s.onload = () => { clearTimeout(timer); done(typeof window.jsQR === "function"); };
      s.onerror = () => { clearTimeout(timer); done(false); };
      document.head.appendChild(s);
    });
    return jsQrLoadPromise;
  }

  async function ensureQrDecoderReady() {
    const [det, hasJsQr] = await Promise.all([getQrBarcodeDetector(), loadJsQrCdn()]);
    return Boolean(det || hasJsQr || typeof window.decodeQrFromImageData === "function");
  }

  function decodePixelsWithAvailableLib(data, w, h) {
    if (!data || !w || !h) return null;
    if (typeof window.decodeQrFromImageData === "function") {
      const hit = window.decodeQrFromImageData(data, w, h);
      if (hit) return hit;
    }
    if (typeof window.jsQR === "function") {
      const hit = window.jsQR(data, w, h, { inversionAttempts: "attemptBoth" });
      if (hit && hit.data) return hit.data;
    }
    return null;
  }

  async function decodeBonQrFromVideo(videoEl, canvasEl, frameTick = 0) {
    if (!videoEl || videoEl.readyState < 2 || !videoEl.videoWidth || !videoEl.videoHeight) return null;

    const det = await getQrBarcodeDetector();
    if (det) {
      try {
        const hits = await det.detect(videoEl);
        if (Array.isArray(hits) && hits[0]?.rawValue) return String(hits[0].rawValue).trim();
      } catch (_) {}
    }

    if (typeof window.decodeQrFromImageData !== "function" && typeof window.jsQR !== "function") {
      return null;
    }

    const canvas = canvasEl || document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    const useCrop = frameTick % 2 === 1 && Math.min(vw, vh) >= 360;
    let sx = 0, sy = 0, sw = vw, sh = vh;
    if (useCrop) {
      const side = Math.round(Math.min(vw, vh) * 0.68);
      sx = Math.round((vw - side) / 2);
      sy = Math.round((vh - side) / 2);
      sw = side;
      sh = side;
    }
    const maxDim = 720;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const dw = Math.max(1, Math.round(sw * scale));
    const dh = Math.max(1, Math.round(sh * scale));
    canvas.width = dw;
    canvas.height = dh;
    ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, dw, dh);
    try {
      const imgData = ctx.getImageData(0, 0, dw, dh);
      return decodePixelsWithAvailableLib(imgData.data, dw, dh);
    } catch (_) {
      return null;
    }
  }

  async function decodeBonQrFromImageFile(file) {
    if (!file) return null;
    if (typeof window.decodeQrFromFile === "function") {
      try {
        const hit = await window.decodeQrFromFile(file);
        if (hit) return hit;
      } catch (_) {}
    }
    const det = await getQrBarcodeDetector();
    if (det && typeof window.createImageBitmap === "function") {
      try {
        const bmp = await window.createImageBitmap(file);
        try {
          const hits = await det.detect(bmp);
          if (Array.isArray(hits) && hits[0]?.rawValue) return String(hits[0].rawValue).trim();
        } finally {
          bmp.close?.();
        }
      } catch (_) {}
    }
    await loadJsQrCdn();
    if (typeof window.decodeQrFromImageData !== "function" && typeof window.jsQR !== "function") {
      return null;
    }
    const objUrl = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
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
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      return decodePixelsWithAvailableLib(imgData.data, w, h);
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }

  async function openQrCameraStream() {
    if (typeof window !== "undefined" && window.isSecureContext === false) {
      throw new Error("تشغيل الكاميرا يتطلب فتح الموقع عبر HTTPS آمن.");
    }
    if (!navigator?.mediaDevices?.getUserMedia) {
      throw new Error("المتصفح لا يدعم تشغيل الكاميرا هنا. يمكنك استخدام قارئ QR اليدوي أو رفع صورة QR.");
    }
    const attempts = [
      { video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
      { video: { facingMode: "environment" }, audio: false },
      { video: true, audio: false }
    ];
    let lastErr = null;
    for (const constraints of attempts) {
      try {
        return await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        lastErr = err;
        if (err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError" || err.name === "SecurityError")) {
          break;
        }
      }
    }
    if (lastErr?.name === "NotAllowedError" || lastErr?.name === "PermissionDeniedError") {
      throw new Error("تم رفض إذن الكاميرا. اسمح للكاميرا من أيقونة القفل في شريط المتصفح أو افتح الصفحة في نافذة مستقلة.");
    }
    if (lastErr?.name === "NotFoundError" || lastErr?.name === "DevicesNotFoundError") {
      throw new Error("لم يتم العثور على كاميرا متصلة بهذا الجهاز. يمكنك استخدام قارئ QR أو رفع صورة.");
    }
    throw new Error("تعذّر فتح الكاميرا (قد تكون مستخدمة من تطبيق آخر أو محجوبة في نافذة المعاينة). استخدم «فحص من صورة QR».");
  }

  if (typeof window.buildBonQrPayload !== "function") {
    window.buildBonQrPayload = buildBonQrPayloadFallback;
  }
  if (typeof window.extractBonNoFromScan !== "function") {
    window.extractBonNoFromScan = extractBonNoFromScanFallback;
  }
  window.generateBonQrSvgFallback = generateBonQrSvgFallback;
  window.ensureQrDecoderReady = ensureQrDecoderReady;
  window.decodeBonQrFromVideo = decodeBonQrFromVideo;
  window.decodeBonQrFromImageFile = decodeBonQrFromImageFile;
  window.openQrCameraStream = openQrCameraStream;
})();


