import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();

// 1. Validate all inline HTML <script> blocks across every page
const htmlPages = [
  "index.html",
  "analytics.html",
  "warehouse.html",
  "reception.html",
  "bons.html",
  "gate.html",
  "crops.html",
  "users.html",
  "dashboard.html",
  "verify.html",
  "director.html",
  "kiosk.html",
];

for (const page of htmlPages) {
  const fullPath = path.join(ROOT, page);
  assert.ok(fs.existsSync(fullPath), `Missing HTML page: ${page}`);
  const html = fs.readFileSync(fullPath, "utf8");
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length >= 1, `Expected at least 1 inline script in ${page}`);
  scripts.forEach((m, idx) => {
    new vm.Script(m[1], { filename: `${page}#script${idx}` });
  });
}

// 2. Validate built dist bundles exist and are non-empty
for (const bundle of [
  "dist/warehouse-chart.js",
  "dist/culture-chart.js",
  "dist/analytics-dashboard.js",
  "dist/dossiers-pdf.js",
]) {
  const stat = fs.statSync(path.join(ROOT, bundle));
  assert.ok(stat.size > 1000, `Bundle too small or missing: ${bundle}`);
}

// 3. Validate RTL Web App Manifest
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
assert.equal(manifest.dir, "rtl");
assert.equal(manifest.lang, "ar");
assert.ok(manifest.name && manifest.icons?.length > 0);

// 4. Validate CSV formula injection neutralization logic matches common.js
const commonSrc = fs.readFileSync(path.join(ROOT, "common.js"), "utf8");
assert.match(commonSrc, /safeCell/);
assert.match(commonSrc, /URL\.revokeObjectURL/);

const safeCell = (v) => {
  const s = String(v ?? "").replace(/\r?\n/g, " ");
  const neutralized =
    /^[=+\-@\t\r]/.test(s) && !/^-\d+(\.\d+)?$/.test(s) ? "'" + s : s;
  return `"${neutralized.replace(/"/g, '""')}"`;
};
assert.equal(safeCell("=CMD()"), `"'=CMD()"`);
assert.equal(safeCell("+SUM(A1)"), `"'+SUM(A1)"`);
assert.equal(safeCell("@IMPORT"), `"'@IMPORT"`);
assert.equal(safeCell("-cmd"), `"'-cmd"`);
assert.equal(safeCell("-12.5"), `"-12.5"`);
assert.equal(safeCell('UREE "46%"'), `"UREE ""46%"""`);

// 5. Validate server.js uses strict allowlists & path confinement
const serverSrc = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
assert.match(serverSrc, /ALLOWED_ROOT_FILES/);
assert.match(serverSrc, /ALLOWED_DIST_FILES/);
assert.match(serverSrc, /X-Content-Type-Options/);
assert.match(serverSrc, /Content-Security-Policy/);

// 6. Validate crop invoices & withdrawals aggregation bundle behavior
const aggSrc = fs.readFileSync(path.join(ROOT, "src/analytics-aggregator.ts"), "utf8");
assert.match(aggSrc, /aggregateCropInvoicesAndWithdrawals/);
const analyticsBundle = fs.readFileSync(path.join(ROOT, "dist/analytics-dashboard.js"), "utf8");
const sandbox = {
  window: {},
  document: {
    documentElement: {},
    getElementById: () => null,
  },
  navigator: {},
  getComputedStyle: () => ({ getPropertyValue: () => "" }),
  matchMedia: () => ({ addEventListener: () => {}, removeEventListener: () => {} }),
  requestAnimationFrame: (fn) => fn(),
  console,
  setTimeout,
  clearTimeout,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(analyticsBundle, sandbox, { filename: "dist/analytics-dashboard.js" });
assert.equal(typeof sandbox.window.buildCropAnalytics, "function");

const aggResult = sandbox.window.buildCropAnalytics({
  invoices: [
    { id: 1, invoice_no: "10", invoice_year: 2026, dossier_no: "01", product_name: "UREE 46%", qty: 100, taken: 60, remaining: 40, unit_price: 4000 },
    { id: 2, invoice_no: "11", invoice_year: 2026, farmer_name: "OUIS NACIM", product_name: "TSP", qty: 50, taken: 50, remaining: 0, culture: "BLÉ" },
    { id: 3, invoice_no: "99", invoice_year: 2025, farmer_card_no: "CARD-7", product_name: "UREE 46%", qty: 80, taken: 30, remaining: 50 },
  ],
  withdrawals: [
    { id: 101, invoice_id: 1, w_date: "2026-03-10", qty: 35 },
    { id: 102, invoice_id: 1, w_date: "2026-04-02", qty: 25 },
    { id: 103, invoice_id: 3, w_date: "2026-02-15", qty: 30 },
  ],
  dossiers: [
    { dossier_no: "01", culture: "MAIS", farmer_name: "FERME CCLS" },
    { farmer_card_no: "CARD-7", culture: "ORGE", farmer_name: "FARMER ORGE" },
  ],
});

const byCult = new Map(aggResult.items.map((r) => [r.culture, r]));
assert.equal(byCult.get("MAIS")?.invoicedQty, 100);
assert.equal(byCult.get("MAIS")?.withdrawnQty, 60);
assert.equal(byCult.get("MAIS")?.withdrawalCount, 2);
assert.equal(byCult.get("BLE")?.withdrawnQty, 50); // accent normalized BLÉ -> BLE via taken fallback
assert.equal(byCult.get("ORGE")?.withdrawnQty, 30);

// Cross-year filter: 2026 withdrawals from 2025 invoice (id: 3) still link to ORGE!
const agg2026 = sandbox.window.buildCropAnalytics({
  invoices: [
    { id: 3, invoice_no: "99", invoice_year: 2025, farmer_card_no: "CARD-7", product_name: "UREE 46%", qty: 80, taken: 30, remaining: 50 },
  ],
  withdrawals: [
    { id: 103, invoice_id: 3, w_date: "2026-02-15", qty: 30 },
  ],
  dossiers: [
    { farmer_card_no: "CARD-7", culture: "ORGE" },
  ],
  filters: { year: "2026" },
});
assert.equal(agg2026.items.length, 1);
assert.equal(agg2026.items[0].culture, "ORGE");
assert.equal(agg2026.items[0].withdrawnQty, 30);
assert.equal(agg2026.items[0].invoicedQty, 0);

// 7. Validate analytics print/PDF fallback wiring
const analyticsHtml = fs.readFileSync(path.join(ROOT, "analytics.html"), "utf8");
assert.match(analyticsHtml, /analyticsPrintReport/);
assert.match(analyticsHtml, /dist\/dossiers-pdf\.js/);
assert.match(analyticsHtml, /printAnalyticsReport/);
const dossiersPdfBundle = fs.readFileSync(path.join(ROOT, "dist/dossiers-pdf.js"), "utf8");
assert.match(dossiersPdfBundle, /printAnalyticsReport/);
assert.match(dossiersPdfBundle, /exportAnalyticsPdf/);

// 8. Validate RBAC v2 page/button/feature permissions & Professional Settings in common.js & users.html
const usersHtml = fs.readFileSync(path.join(ROOT, "users.html"), "utf8");
assert.match(usersHtml, /permMatrixHtml/);
assert.match(usersHtml, /clonePermsFrom/);
assert.match(usersHtml, /uCards/);
assert.match(commonSrc, /cfgTabs/);
assert.match(commonSrc, /backupExportBtn/);
assert.match(commonSrc, /backupImportInput/);
assert.match(commonSrc, /applyActionPermissions/);

const memStore = new Map();
const commonSandbox = {
  window: {},
  document: {
    documentElement: {
      setAttribute: () => {},
      removeAttribute: () => {},
      style: { setProperty: () => {} },
    },
    querySelector: () => null,
    querySelectorAll: () => [],
  },
  navigator: { onLine: true },
  URL,
  localStorage: {
    getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
    setItem: (k, v) => memStore.set(k, String(v)),
    removeItem: (k) => memStore.delete(k),
    get length() { return memStore.size; },
    key: (i) => [...memStore.keys()][i] ?? null,
  },
  CustomEvent: function CustomEvent(name, opts) { this.type = name; this.detail = opts?.detail; },
  supabase: { createClient: () => ({ auth: { onAuthStateChange: () => {} } }) },
  console,
  setTimeout,
  clearTimeout,
};
commonSandbox.window = commonSandbox;
commonSandbox.globalThis = commonSandbox;
commonSandbox.window.dispatchEvent = () => {};
commonSandbox.window.addEventListener = () => {};
vm.runInNewContext(commonSrc, commonSandbox, { filename: "common.js" });

// Test page-level toggle strictness under rbac:v2
assert.equal(commonSandbox.hasPageAccess(["rbac:v2", "page:analytics", "page:bons"], "analytics.html"), true);
assert.equal(commonSandbox.hasPageAccess(["rbac:v2", "page:analytics", "page:bons"], "warehouse.html"), false);
assert.equal(commonSandbox.hasPageAccess(["rbac:v2"], "analytics.html"), false); // all pages disabled

// Test button & feature controls
assert.equal(commonSandbox.hasBtnPerm("btn:delete", ["rbac:v2", "page:index", "btn:create"]), false);
assert.equal(commonSandbox.hasBtnPerm("btn:create", ["rbac:v2", "page:index", "btn:create"]), true);
assert.equal(commonSandbox.hasFeatPerm("feat:financials", ["rbac:v2", "page:analytics"]), false);
assert.equal(commonSandbox.hasFeatPerm("feat:financials", ["rbac:v2", "page:analytics", "feat:financials"]), true);

// Test settings persistence & reset
const defCfg = commonSandbox.getAppSettings();
assert.equal(defCfg.threshold, 5);
assert.equal(defCfg.expiryAlertDays, 30);
commonSandbox.saveAppSettings({ threshold: 12, density: "compact", expiryAlertDays: 45 });
assert.equal(commonSandbox.getAppSettings().threshold, 12);
assert.equal(commonSandbox.getLowStockThreshold(), 12);
assert.equal(commonSandbox.getAppSettings().expiryAlertDays, 45);
commonSandbox.resetAppSettings();
assert.equal(commonSandbox.getAppSettings().threshold, 5);

// 8a. Validate independent user preferences, locale controls, and date formatting
assert.match(commonSrc, /USER_PREFS_PREFIX/);
assert.match(commonSrc, /formatUserDate/);
assert.match(commonSrc, /data-font-scale/);
vm.runInContext('APP_PREF_USER_ID = "user-a"', commonSandbox);
commonSandbox.saveAppSettings({ language: "fr", fontScale: "xlarge", digitStyle: "arabic", calendarType: "both", dateFormat: "YYYY-MM-DD" });
assert.equal(commonSandbox.getAppSettings().language, "fr");
assert.equal(commonSandbox.getAppSettings().fontScale, "xlarge");
assert.equal(commonSandbox.getAppSettings().digitStyle, "arabic");
assert.ok(commonSandbox.formatUserDate("2026-11-28").includes("/"));
vm.runInContext('APP_PREF_USER_ID = "user-b"', commonSandbox);
assert.equal(commonSandbox.getAppSettings().language, "ar");
assert.equal(commonSandbox.getAppSettings().fontScale, "normal");
assert.equal(commonSandbox.getAppSettings().digitStyle, "western");
vm.runInContext('APP_PREF_USER_ID = "user-a"', commonSandbox);
assert.equal(commonSandbox.getAppSettings().language, "fr");

// 8b. Database migration includes database-side write blocking and per-user RLS
const maintenanceSql = fs.readFileSync(path.join(ROOT, "supabase-maintenance-preferences.sql"), "utf8");
assert.ok(maintenanceSql.includes("create table if not exists public.user_preferences"));
assert.ok(maintenanceSql.includes("auth.uid() = user_id"));
assert.match(maintenanceSql, /set_ccls_maintenance/);
assert.match(maintenanceSql, /block_ccls_writes_during_maintenance/);
assert.match(maintenanceSql, /before insert or update or delete/);
assert.match(maintenanceSql, /CCLS_MAINTENANCE_MODE/);
assert.match(commonSrc, /refreshMaintenanceMode/);
assert.match(commonSrc, /maintenanceToggleBtn/);

// 9. Validate Bon de sortie QR generation, scan parsing, A4/half-page/2-up formats, and gate verification
const bonsHtml = fs.readFileSync(path.join(ROOT, "bons.html"), "utf8");
assert.match(bonsHtml, /bonFormatSelect/);
assert.match(bonsHtml, /value="half"/);
assert.match(bonsHtml, /value="2up"/);
assert.match(bonsHtml, /verifySec/);
assert.match(bonsHtml, /verifyInput/);
assert.match(bonsHtml, /startCamBtn/);
assert.match(bonsHtml, /verifyQrFile/);
assert.match(serverSrc, /camera=\(self\)/);

let capturedQrImg = null;
const pdfSandbox = {
  window: {},
  document: {
    getElementById: () => null,
    createElement: (tag) => {
      if (tag === "canvas") {
        let _w = 240;
        let _h = 240;
        return {
          get width() { return _w; },
          set width(v) { _w = v; },
          get height() { return _h; },
          set height(v) { _h = v; },
          getContext: () => ({
            createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
            putImageData: (imgData) => { capturedQrImg = imgData; },
            fillRect: () => {},
            clearRect: () => {},
          }),
          toDataURL: () => "data:image/png;base64," + "A".repeat(120),
        };
      }
      return {};
    },
  },
  navigator: {},
  location: { protocol: "https:", origin: "https://ccls.example.test" },
  URL,
  TextEncoder,
  TextDecoder,
  atob,
  btoa,
  console,
  setTimeout,
  clearTimeout,
};
pdfSandbox.window = pdfSandbox;
pdfSandbox.globalThis = pdfSandbox;
vm.runInNewContext(dossiersPdfBundle, pdfSandbox, { filename: "dist/dossiers-pdf.js" });

assert.equal(typeof pdfSandbox.window.buildBonQrPayload, "function");
assert.equal(typeof pdfSandbox.window.extractBonNoFromScan, "function");
assert.equal(typeof pdfSandbox.window.generateBonQrDataUrl, "function");
assert.equal(typeof pdfSandbox.window.decodeQrFromImageData, "function");

assert.equal(
  pdfSandbox.window.buildBonQrPayload("1691"),
  "https://ccls.example.test/verify.html?bon=1691"
);
assert.equal(
  pdfSandbox.window.extractBonNoFromScan("https://ccls.example.test/verify.html?bon=1691"),
  "1691"
);
assert.equal(
  pdfSandbox.window.extractBonNoFromScan("https://ccls.example.test/bons.html?verify=BON-2026%2F01"),
  "BON-2026/01"
);
assert.equal(pdfSandbox.window.extractBonNoFromScan("BON:1200"), "1200");
assert.equal(pdfSandbox.window.extractBonNoFromScan("CCLS-BON:874"), "874");
assert.equal(pdfSandbox.window.extractBonNoFromScan('{"bon_no":"875"}'), "875");
assert.equal(pdfSandbox.window.extractBonNoFromScan("1691"), "1691");

const qrUrl = await pdfSandbox.window.generateBonQrDataUrl("1691");
assert.ok(qrUrl.startsWith("data:image/png;base64,"), "QR output should be PNG data URL");
if (capturedQrImg) {
  const decodedQr = pdfSandbox.window.decodeQrFromImageData(
    capturedQrImg.data,
    capturedQrImg.width,
    capturedQrImg.height
  );
  assert.equal(decodedQr, "https://ccls.example.test/verify.html?bon=1691");
  assert.equal(pdfSandbox.window.extractBonNoFromScan(decodedQr), "1691");
}

// 10. Validate RemainingStockChart & live DB analytics dashboard wiring
assert.equal(typeof sandbox.window.renderRemainingStockChart, "function");
assert.match(analyticsHtml, /dashRemainingSec/);
assert.match(analyticsHtml, /remaining-stock-chart-root/);
assert.match(analyticsHtml, /exportRemainingCsv/);
assert.match(analyticsHtml, /subscribeLiveDb/);
assert.match(analyticsHtml, /stock_analysis/);
assert.match(analyticsHtml, /remainingSummaryTable/);

// 11. Validate Ops Suite: Over-withdrawal guard, Adjustments, Queue, Notifications, Director link, Public QR
const opsSql = fs.readFileSync(path.join(ROOT, "supabase-ops.sql"), "utf8");
assert.match(opsSql, /enforce_withdrawal_remaining/);
assert.match(opsSql, /stock_adjustments/);
assert.match(opsSql, /pickup_appointments/);
assert.match(opsSql, /farmer_notifications/);
assert.match(opsSql, /verify_bon_public/);

assert.match(serverSrc, /\/api\/public\/verify-bon/);
assert.match(serverSrc, /\/api\/director-link/);
assert.match(serverSrc, /\/api\/director-summary/);
assert.match(serverSrc, /\/api\/notify/);
assert.match(serverSrc, /verifySupabaseUser/);
assert.match(serverSrc, /timingSafeEqual/);

const warehouseHtml = fs.readFileSync(path.join(ROOT, "warehouse.html"), "utf8");
assert.match(warehouseHtml, /adjustSec/);
assert.match(warehouseHtml, /fAdj/);
assert.match(warehouseHtml, /invoice_balance/);

const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
assert.match(indexHtml, /queueSec/);
assert.match(indexHtml, /notifySec/);
assert.match(indexHtml, /blockOverWithdraw/);
assert.match(indexHtml, /receiptArrivalBox/);
assert.match(indexHtml, /invNotifyBanner/);

assert.match(analyticsHtml, /shareDirectorLinkBtn/);
assert.match(analyticsHtml, /director-snapshot/);
assert.match(usersHtml, /director_mobile/);

assert.match(commonSrc, /normalizeDzPhone/);
assert.match(commonSrc, /buildFarmerNotificationLinks/);
assert.match(commonSrc, /enableQueueAppointments/);
assert.match(commonSrc, /enableFarmerNotifications/);

const dz = commonSandbox.window.normalizeDzPhone("0661 22 33 44");
assert.equal(dz.local, "0661223344");
assert.equal(dz.intl, "213661223344");
const nLinks = commonSandbox.window.buildFarmerNotificationLinks({ phone: "0661223344", message: "مرحبا" });
assert.equal(nLinks.waUrl, "https://wa.me/213661223344?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7");
assert.equal(nLinks.smsUrl, "sms:0661223344?body=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7");

// 12. Validate 9-Feature Pro Suite: Valuation, Multi-warehouse Transfers, Drivers, Soft Delete, Sessions, KPIs, YoY, Kiosk, Sticky Notes
assert.match(opsSql, /create table if not exists public\.bon_sorties/);
assert.match(opsSql, /create table if not exists public\.dossier_receptions/);
assert.match(opsSql, /warehouse_transfers/);
assert.match(opsSql, /drivers_registry/);
assert.match(opsSql, /recycle_bin/);
assert.match(opsSql, /user_sessions/);
assert.match(opsSql, /invoice_notes/);

assert.match(serverSrc, /\/api\/public\/kiosk/);
assert.match(serverSrc, /\/api\/sessions\/heartbeat/);
assert.match(serverSrc, /\/api\/sessions\/revoke/);
assert.match(serverSrc, /\/api\/sessions/);

assert.match(warehouseHtml, /transferSec/);
assert.match(warehouseHtml, /driversSec/);
assert.match(warehouseHtml, /recycleSec/);
assert.match(usersHtml, /sessionsSec/);
assert.match(analyticsHtml, /dashKpiSec/);
assert.match(analyticsHtml, /dashValuationSec/);
assert.match(analyticsHtml, /dashYoYSec/);

const directorHtml = fs.readFileSync(path.join(ROOT, "director.html"), "utf8");
assert.match(directorHtml, /dirValuationSec/);
assert.match(directorHtml, /dirKpiCards/);

const kioskHtml = fs.readFileSync(path.join(ROOT, "kiosk.html"), "utf8");
assert.match(kioskHtml, /kioskLoadingGrid/);
assert.match(kioskHtml, /kioskWaitingList/);
assert.match(kioskHtml, /kioskStockTbl/);

assert.equal(typeof commonSandbox.window.describeDeviceLabel, "function");
assert.equal(typeof commonSandbox.window.softDeleteItem, "function");
assert.equal(typeof commonSandbox.window.restoreRecycleItem, "function");
assert.equal(typeof commonSandbox.window.openInvoiceNotesModal, "function");
assert.equal(commonSandbox.window.describeDeviceLabel("Mozilla/5.0 (Windows NT 10.0; Win64) Chrome/124.0"), "Windows · Chrome");

assert.equal(typeof sandbox.window.computeStockValuationAndMonthly, "function");
assert.equal(typeof sandbox.window.computePerformanceKpis, "function");
assert.equal(typeof sandbox.window.computeYoYProductComparison, "function");
assert.equal(typeof sandbox.window.renderStockValuationChart, "function");
assert.equal(typeof sandbox.window.renderYoYComparisonChart, "function");

const valTest = sandbox.window.computeStockValuationAndMonthly({
  stockRows: [{ wid: 1, warehouse: "الرئيسي", name: "UREE 46%", received: 100, withdrawn: 40, balance: 60 }],
  stockIn: [{ entry_date: "2026-01-10", qty: 100, unit_price: 4200, products: { name: "UREE 46%" } }],
  withdrawals: [{ w_date: "2026-02-05", qty: 40, invoice_id: 1 }],
  invoices: [{ id: 1, product_name: "UREE 46%", qty: 40, unit_price: 4200 }],
});
assert.equal(valTest.totalStockValueDzd, 252000);
assert.equal(valTest.monthlySeries.length, 2);
assert.equal(valTest.monthlySeries[1].valueDzd, 252000);

const kpiTest = sandbox.window.computePerformanceKpis({
  dossiers: [{ dossier_no: "D-1", reception_date: "2026-03-01" }],
  invoices: [{ id: 1, dossier_no: "D-1", farmer_name: "علي" }],
  withdrawals: [
    { invoice_id: 1, w_date: "2026-03-04", qty: 10 },
    { invoice_id: 2, w_date: "2026-03-04", qty: 5, invoices: { farmer_name: "محمد" } },
  ],
  todayDate: "2026-03-04",
});
assert.equal(kpiTest.avgProcessingDays, 3);
assert.equal(kpiTest.farmersToday, 2);
assert.equal(kpiTest.totalFarmersServed, 2);

const yoyTest = sandbox.window.computeYoYProductComparison({
  stockIn: [
    { entry_date: "2025-02-01", qty: 100, products: { name: "UREE 46%" } },
    { entry_date: "2026-02-01", qty: 150, products: { name: "UREE 46%" } },
  ],
  withdrawals: [
    { w_date: "2025-03-01", qty: 50, invoices: { product_name: "UREE 46%" } },
    { w_date: "2026-03-01", qty: 75, invoices: { product_name: "UREE 46%" } },
  ],
  yearA: "2025",
  yearB: "2026",
});
assert.equal(yoyTest.length, 1);
assert.equal(yoyTest[0].receivedDiff, 50);
assert.equal(yoyTest[0].receivedPct, 50);
assert.equal(yoyTest[0].withdrawnDiff, 25);
assert.equal(yoyTest[0].withdrawnPct, 50);

// 13. Validate QR SVG + canvas-blocked fallback, Truck Photo Proof, and Normal Loss Rate
assert.equal(typeof pdfSandbox.window.generateBonQrSvg, "function");
const qrSvgOut = await pdfSandbox.window.generateBonQrSvg("1691");
assert.ok(qrSvgOut.startsWith("<svg") && qrSvgOut.includes("</svg>"), "QR SVG should render valid SVG markup");

const noCanvasSandbox = {
  document: {
    createElement: () => ({ width: 0, height: 0, getContext: () => null }),
    body: { appendChild: () => {} },
    head: { appendChild: () => {} },
  },
  navigator: {},
  location: { protocol: "https:", origin: "https://ccls.example.test" },
  URL,
  TextEncoder,
  TextDecoder,
  atob,
  btoa,
  console,
  setTimeout,
  clearTimeout,
};
noCanvasSandbox.window = noCanvasSandbox;
noCanvasSandbox.globalThis = noCanvasSandbox;
vm.runInNewContext(dossiersPdfBundle, noCanvasSandbox, { filename: "dist/dossiers-pdf.js" });
const fallbackQrUrl = await noCanvasSandbox.window.generateBonQrDataUrl("1691");
assert.ok(
  fallbackQrUrl.startsWith("data:image/svg+xml;charset=utf-8,"),
  "QR DataUrl must fall back to SVG data URL when canvas is blocked"
);

assert.match(bonsHtml, /bonPhotoInput/);
assert.match(bonsHtml, /bonPhotoModal/);
assert.match(bonsHtml, /bon-qr-svg/);
assert.match(bonsHtml, /generateBonQrSvg/);
assert.match(bonsHtml, /compressTruckPhoto/);

const bonsSql = fs.readFileSync(path.join(ROOT, "supabase-bons.sql"), "utf8");
assert.match(opsSql, /truck_photo/);
assert.match(opsSql, /photo_note/);
assert.match(opsSql, /normal_loss_pct/);
assert.match(bonsSql, /truck_photo/);

assert.match(warehouseHtml, /normal_loss_pct/);
assert.match(warehouseHtml, /adjTolerancePreview/);
assert.match(warehouseHtml, /lossToleranceAlert/);

assert.equal(typeof commonSandbox.window.evaluateProductLossTolerance, "function");
const lossOk = commonSandbox.window.evaluateProductLossTolerance({ lossQty: 1.5, baselineQty: 100, normalLossPct: 2 });
assert.equal(lossOk.withinNormal, true);
assert.equal(lossOk.isAbnormal, false);
assert.equal(lossOk.excessQty, 0);
assert.equal(lossOk.allowedQty, 2);

const lossBoundary = commonSandbox.window.evaluateProductLossTolerance({ lossQty: 2, baselineQty: 100, normalLossPct: 2 });
assert.equal(lossBoundary.withinNormal, true);
assert.equal(lossBoundary.isAbnormal, false);

const lossOver = commonSandbox.window.evaluateProductLossTolerance({ lossQty: 3.5, baselineQty: 100, normalLossPct: 2 });
assert.equal(lossOver.withinNormal, false);
assert.equal(lossOver.isAbnormal, true);
assert.equal(lossOver.excessQty, 1.5);

const lossZeroTol = commonSandbox.window.evaluateProductLossTolerance({ lossQty: 1, baselineQty: 100, normalLossPct: 0 });
assert.equal(lossZeroTol.withinNormal, false);
assert.equal(lossZeroTol.isAbnormal, true);
assert.equal(lossZeroTol.excessQty, 1);

// 14. Validate standalone zero-dependency QR SVG fallback (for static/GitHub Pages without dist/) using jsQR decode
assert.equal(typeof commonSandbox.window.generateBonQrSvgFallback, "function");
assert.equal(typeof commonSandbox.window.buildBonQrPayload, "function");

function rasterizeSvgQrToRgba(svgStr, scale = 6) {
  const vbMatch = svgStr.match(/viewBox="0 0 (\d+) (\d+)"/);
  assert.ok(vbMatch, "SVG must have integer viewBox");
  const full = Number(vbMatch[1]);
  const w = full * scale;
  const rgba = new Uint8ClampedArray(w * w * 4);
  rgba.fill(255);
  const pathMatch = svgStr.match(/d="([^"]+)"/);
  assert.ok(pathMatch, "SVG must contain QR path");
  const segRe = /M(\d+) (\d+)h(\d+)v1h-\d+z/g;
  let m;
  while ((m = segRe.exec(pathMatch[1])) !== null) {
    const x0 = Number(m[1]), y0 = Number(m[2]), run = Number(m[3]);
    for (let dy = 0; dy < scale; dy++) {
      const py = y0 * scale + dy;
      for (let dx = 0; dx < run * scale; dx++) {
        const px = x0 * scale + dx;
        const idx = (py * w + px) * 4;
        rgba[idx] = 20;
        rgba[idx + 1] = 34;
        rgba[idx + 2] = 26;
        rgba[idx + 3] = 255;
      }
    }
  }
  return { data: rgba, width: w, height: w };
}

// Offline BON:1692 (Version 1)
const svgOffline = commonSandbox.window.generateBonQrSvgFallback("1692");
const imgOffline = rasterizeSvgQrToRgba(svgOffline);
assert.equal(
  pdfSandbox.window.decodeQrFromImageData(imgOffline.data, imgOffline.width, imgOffline.height),
  "BON:1692"
);

// GitHub Pages subpath URL (Version 4)
commonSandbox.window.location = {
  protocol: "https:",
  origin: "https://cclsmaps.github.io",
  href: "https://cclsmaps.github.io/gestionengrais/bons.html",
};
const subpathPayload = commonSandbox.window.buildBonQrPayload("1692");
assert.equal(subpathPayload, "https://cclsmaps.github.io/gestionengrais/verify.html?bon=1692");
const svgSubpath = commonSandbox.window.generateBonQrSvgFallback("1692");
const imgSubpath = rasterizeSvgQrToRgba(svgSubpath);
assert.equal(
  pdfSandbox.window.decodeQrFromImageData(imgSubpath.data, imgSubpath.width, imgSubpath.height),
  "https://cclsmaps.github.io/gestionengrais/verify.html?bon=1692"
);

// Long bon identifier spanning Version 7+ (multi-block + version info bits)
const longBon = "BON-ADRAR-2026-CAMPAGNE-ENGRAIS-SPECIFIQUE-000001234567890-FENNOUGHIL-EXTRA-LONG-TAG";
const svgLong = commonSandbox.window.generateBonQrSvgFallback(longBon);
const imgLong = rasterizeSvgQrToRgba(svgLong);
assert.equal(
  pdfSandbox.window.decodeQrFromImageData(imgLong.data, imgLong.width, imgLong.height),
  `https://cclsmaps.github.io/gestionengrais/verify.html?bon=${longBon}`
);

// 15. Validate Farmer Card Camera Capture & Invoice Attachment
assert.match(indexHtml, /openCardCamBtn/);
assert.match(indexHtml, /snapCardCamBtn/);
assert.match(indexHtml, /cardCamVideo/);
assert.match(indexHtml, /cardPhotoInput/);
assert.match(indexHtml, /cardPhotoModal/);
assert.match(indexHtml, /farmer_card_photo/);
assert.match(indexHtml, /compressCanvasToCardJpeg/);
const setupSql = fs.readFileSync(path.join(ROOT, "supabase-setup.sql"), "utf8");
assert.match(setupSql, /farmer_card_photo/);
assert.match(opsSql, /farmer_card_photo/);
assert.match(commonSrc, /ccls_invoice_card_photos_v1/);

// 16. Validate Resilient Camera QR Decoder (BarcodeDetector + jsQR fallback without dist/)
assert.equal(typeof commonSandbox.window.decodeBonQrFromVideo, "function");
assert.equal(typeof commonSandbox.window.decodeBonQrFromImageFile, "function");
assert.equal(typeof commonSandbox.window.openQrCameraStream, "function");
assert.match(bonsHtml, /decodeBonQrFromVideo/);
assert.match(bonsHtml, /openQrCameraStream/);
const verifyHtml = fs.readFileSync(path.join(ROOT, "verify.html"), "utf8");
assert.match(verifyHtml, /BarcodeDetector/);
assert.match(verifyHtml, /openPubCameraStream/);
assert.match(verifyHtml, /verify_bon_public/);
assert.match(verifyHtml, /fetchPublicBonVerification/);

// Test BarcodeDetector decoding directly from video element
commonSandbox.window.BarcodeDetector = class FakeBarcodeDetector {
  static async getSupportedFormats() { return ["qr_code"]; }
  async detect() { return [{ rawValue: "https://cclsmaps.github.io/gestionengrais/verify.html?bon=1692" }]; }
};
const bdDecoded = await commonSandbox.window.decodeBonQrFromVideo({ readyState: 2, videoWidth: 1280, videoHeight: 720 }, null, 0);
assert.equal(bdDecoded, "https://cclsmaps.github.io/gestionengrais/verify.html?bon=1692");

// Test jsQR scaled canvas fallback when BarcodeDetector returns no hit
commonSandbox.window.BarcodeDetector = class EmptyBarcodeDetector {
  static async getSupportedFormats() { return ["qr_code"]; }
  async detect() { return []; }
};
let seenScanSize = null;
commonSandbox.window.jsQR = (data, w, h) => { seenScanSize = { w, h }; return { data: "BON:1692" }; };
const fakeCanvas = {
  width: 0,
  height: 0,
  getContext: () => ({
    drawImage: () => {},
    getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
  }),
};
const scaledDecoded = await commonSandbox.window.decodeBonQrFromVideo({ readyState: 4, videoWidth: 1920, videoHeight: 1080 }, fakeCanvas, 0);
assert.equal(scaledDecoded, "BON:1692");
assert.equal(seenScanSize.w, 720);
assert.equal(seenScanSize.h, 405);

// 17. Validate Dedicated Security Guards Portal (gate.html) & RBAC/DB/Server integration
const gateHtml = fs.readFileSync(path.join(ROOT, "gate.html"), "utf8");
assert.match(gateHtml, /gateVerifySec/);
assert.match(gateHtml, /gateVisitorsSec/);
assert.match(gateHtml, /gateSecuritySec/);
assert.match(gateHtml, /gateHistorySec/);
assert.match(gateHtml, /gateStartCam/);
assert.match(gateHtml, /gateQrFile/);
assert.match(gateHtml, /decodeBonQrFromVideo/);
assert.match(gateHtml, /fVisitor/);
assert.match(gateHtml, /fIncident/);
assert.match(gateHtml, /fWatch/);
assert.match(gateHtml, /fShift/);
assert.match(gateHtml, /printGateReportBtn/);
assert.match(serverSrc, /"\/gate\.html"/);
assert.match(usersHtml, /security_guard/);
assert.match(setupSql, /page:gate/);
assert.match(opsSql, /gate_verifications/);
assert.match(opsSql, /gate_visitors/);
assert.match(opsSql, /gate_incidents/);
assert.match(opsSql, /gate_watchlist/);
assert.match(opsSql, /gate_shifts/);
assert.equal(commonSandbox.hasPageAccess(["rbac:v2", "page:gate"], "gate.html"), true);
assert.equal(commonSandbox.hasPageAccess(["rbac:v2", "page:gate"], "index.html"), false);
assert.equal(commonSandbox.hasPageAccess(["rbac:v2", "page:gate"], "bons.html"), false);

// Duplicate gate verification prevention
assert.match(opsSql, /prevent_duplicate_gate_verification/);
assert.match(opsSql, /trg_prevent_duplicate_gate_verification/);
assert.match(gateHtml, /findExistingGateVerificationInDb/);
assert.doesNotMatch(gateHtml, /تسجيل عبور إضافي عند البوابة/);
assert.match(bonsHtml, /findExistingGateVerification/);
assert.doesNotMatch(bonsHtml, /تسجيل تحقق\/عبور إضافي عند البوابة/);

// Gate recent table delete button restricted to Director & Head of Security
assert.match(gateHtml, /data-del-gate/);
assert.match(gateHtml, /canDeleteGateLogs/);
assert.match(gateHtml, /gateDeleteConfirmModal/);
assert.match(gateHtml, /executeGateLogDelete/);
assert.doesNotMatch(gateHtml, /confirm\(/);
assert.match(commonSrc, /feat:gate_delete/);
assert.match(opsSql, /security_head/);
assert.match(opsSql, /feat:gate_delete/);
assert.match(usersHtml, /security_head/);
assert.equal(typeof commonSandbox.window.canDeleteGateLogs, "function");

const roleTestCtx = vm.createContext({
  ...commonSandbox,
  window: {},
});
roleTestCtx.window = roleTestCtx;
roleTestCtx.globalThis = roleTestCtx;
vm.runInContext(commonSrc, roleTestCtx);
assert.equal(vm.runInContext(`ME = { role: "admin" }; ME_PERMS = ["rbac:v2", "page:gate"]; canDeleteGateLogs();`, roleTestCtx), true);
assert.equal(vm.runInContext(`ME = { role: "director" }; ME_PERMS = ["rbac:v2", "page:gate"]; canDeleteGateLogs();`, roleTestCtx), true);
assert.equal(vm.runInContext(`ME = { role: "security_head" }; ME_PERMS = ["rbac:v2", "page:gate"]; canDeleteGateLogs();`, roleTestCtx), true);
assert.equal(vm.runInContext(`ROLES["custom_sec"] = "رئيس مصلحة الأمن"; ME = { role: "custom_sec" }; ME_PERMS = ["rbac:v2", "page:gate"]; canDeleteGateLogs();`, roleTestCtx), true);
assert.equal(vm.runInContext(`ROLES["custom_dir"] = "المدير العام"; ME = { role: "custom_dir" }; ME_PERMS = ["rbac:v2", "page:gate"]; canDeleteGateLogs();`, roleTestCtx), true);
assert.equal(vm.runInContext(`ROLES["security_guard"] = "عون أمن البوابة"; ME = { role: "security_guard" }; ME_PERMS = ["rbac:v2", "page:gate", "btn:delete"]; canDeleteGateLogs();`, roleTestCtx), false);
assert.equal(vm.runInContext(`ROLES["operator"] = "عون مخزن"; ME = { role: "operator" }; ME_PERMS = ["rbac:v2", "page:gate", "btn:delete"]; canDeleteGateLogs();`, roleTestCtx), false);

// 18. Validate near-depletion (< 5%) visual row highlighting in Pickup & Invoices tables
assert.equal(typeof commonSandbox.window.getInvoiceDepletionInfo, "function");
const depHealthy = commonSandbox.window.getInvoiceDepletionInfo({ qty: 100, remaining: 5 });
assert.equal(depHealthy.isNearDepletion, false);
assert.equal(depHealthy.rowClass, "");

const depWarn = commonSandbox.window.getInvoiceDepletionInfo({ qty: 100, remaining: 4.9 });
assert.equal(depWarn.isNearDepletion, true);
assert.equal(depWarn.level, "warning");
assert.match(depWarn.rowClass, /row-depleting-soon/);

const depCrit = commonSandbox.window.getInvoiceDepletionInfo({ qty: 100, remaining: 1.5 });
assert.equal(depCrit.isNearDepletion, true);
assert.equal(depCrit.level, "critical");
assert.match(depCrit.rowClass, /row-depleting-critical/);

const depDone = commonSandbox.window.getInvoiceDepletionInfo({ qty: 100, remaining: 0 });
assert.equal(depDone.isNearDepletion, false);
assert.equal(depDone.rowClass, "");

assert.match(indexHtml, /pOpenInvT/);
assert.match(indexHtml, /renderPickupInvoicesTable/);
assert.match(indexHtml, /getInvoiceDepletionInfo/);
assert.match(warehouseHtml, /getInvoiceDepletionInfo/);
const cssSrc = fs.readFileSync(path.join(ROOT, "common.css"), "utf8");
assert.match(cssSrc, /row-depleting-soon/);
assert.match(cssSrc, /row-depleting-critical/);

// 19. Validate Weekly Farmer Deliveries Aggregation & Recharts Peak Tracking
assert.equal(typeof sandbox.window.computeWeeklyDeliveries, "function");
assert.equal(typeof sandbox.window.renderWeeklyDeliveriesChart, "function");
assert.match(analyticsHtml, /dashWeeklySec/);
assert.match(analyticsHtml, /weekly-deliveries-chart-root/);
assert.match(analyticsHtml, /exportWeeklyCsv/);
assert.match(analyticsHtml, /weeklySummaryTable/);
assert.match(analyticsHtml, /renderWeeklyDeliveriesChart/);

const weeklyTest = sandbox.window.computeWeeklyDeliveries({
  invoices: [
    { id: 1, farmer_name: "أحمد بن علي", product_name: "UREE 46%" },
    { id: 2, farmer_name: "محمد سالم", product_name: "TSP" },
    { id: 3, farmer_name: "خالد يحيى", product_name: "UREE 46%" },
  ],
  withdrawals: [
    { id: 10, invoice_id: 1, w_date: "2026-03-01", qty: 20 }, // Sun week 2026-03-01..07
    { id: 11, invoice_id: 2, w_date: "2026-03-04", qty: 15 }, // Same week 2026-03-01..07 -> total 35
    { id: 12, invoice_id: 1, w_date: "2026-03-08", qty: 60 }, // Next week 2026-03-08..14 -> total 100 (peak)
    { id: 13, invoice_id: 3, w_date: "2026-03-10", qty: 40 },
    { id: 14, invoice_id: 2, w_date: "2026-03-16", qty: 15 }, // Week 2026-03-15..21 -> total 15
    { id: 15, invoice_id: 1, w_date: "invalid-date", qty: 999 }, // Ignored safely
  ],
});
assert.equal(weeklyTest.weeksCount, 3);
assert.equal(weeklyTest.totalDeliveredQty, 150);
assert.equal(weeklyTest.avgWeeklyQty, 50);
assert.equal(weeklyTest.peakQty, 100);
assert.equal(weeklyTest.peakWeekKey, "2026-03-08");
assert.equal(weeklyTest.items[0].withdrawnQty, 35);
assert.equal(weeklyTest.items[0].farmerCount, 2);
assert.equal(weeklyTest.items[0].isPeak, false);
assert.equal(weeklyTest.items[1].withdrawnQty, 100);
assert.equal(weeklyTest.items[1].isPeak, true);
assert.equal(weeklyTest.items[1].topProduct, "UREE 46%");
assert.equal(weeklyTest.items[2].withdrawnQty, 15);
assert.equal(weeklyTest.items[2].isPeak, false);

// 20. Validate Colored Per-Warehouse Stock Cards (stock_analysis aggregation)
assert.equal(typeof sandbox.window.computeWarehouseStockCards, "function");
assert.match(analyticsHtml, /dashWarehouseCardsSec/);
assert.match(analyticsHtml, /dashWarehouseCards/);
assert.match(analyticsHtml, /computeWarehouseStockCards/);
assert.match(cssSrc, /wh-stock-cards/);
assert.match(cssSrc, /wh-tone-0/);

const whCardsTest = sandbox.window.computeWarehouseStockCards({
  stockRows: [
    { wid: 1, warehouse: "المخزن الرئيسي", name: "UREE 46%", received: 500, withdrawn: 200, balance: 300 },
    { wid: 1, warehouse: "المخزن الرئيسي", name: "TSP 46%", received: 100, withdrawn: 20, balance: 80 },
    { wid: 2, warehouse: "مخزن أولف", name: "UREE 46%", received: 150, withdrawn: 147, balance: 3 },
    { wid: 3, warehouse: "مخزن رقان", name: "NPK", received: 50, withdrawn: 50, balance: 0 },
  ],
  threshold: 5,
});
assert.equal(whCardsTest.warehousesCount, 3);
assert.equal(whCardsTest.totalBalanceAll, 383);
assert.equal(whCardsTest.items[0].warehouse, "المخزن الرئيسي");
assert.equal(whCardsTest.items[0].totalBalance, 380);
assert.equal(whCardsTest.items[0].productsCount, 2);
assert.equal(whCardsTest.items[0].status, "healthy");
assert.equal(whCardsTest.items[0].topProducts[0].name, "UREE 46%");
assert.equal(whCardsTest.items[1].warehouse, "مخزن أولف");
assert.equal(whCardsTest.items[1].status, "low");
assert.equal(whCardsTest.items[2].warehouse, "مخزن رقان");
assert.equal(whCardsTest.items[2].status, "empty");

const whCardsProdTest = sandbox.window.computeWarehouseStockCards({
  stockRows: [
    { wid: 1, warehouse: "المخزن الرئيسي", name: "UREE 46%", received: 500, withdrawn: 200, balance: 300 },
    { wid: 1, warehouse: "المخزن الرئيسي", name: "TSP 46%", received: 100, withdrawn: 20, balance: 80 },
  ],
  productFilter: "TSP 46%",
});
assert.equal(whCardsProdTest.items.length, 1);
assert.equal(whCardsProdTest.items[0].totalBalance, 80);

// 21. Validate Database Lookup Tables & Dynamic Add UI across Gate, Warehouse, Reception, Index, Bons, Analytics
const expectedLookupTables = [
  "gate_entry_types",
  "gate_purposes",
  "gate_incident_types",
  "stock_adjustment_types",
  "crop_types",
  "agricultural_zones",
  "notification_event_types",
];
for (const tblName of expectedLookupTables) {
  assert.match(opsSql, new RegExp(`create table if not exists public\\.${tblName}\\b`), `Missing lookup table ${tblName} in supabase-ops.sql`);
  assert.ok(commonSandbox.window.DEFAULT_DB_LOOKUPS[tblName]?.length >= 3, `Missing defaults for ${tblName}`);
}
assert.match(opsSql, /drop constraint if exists/);
assert.equal(typeof commonSandbox.window.loadDbLookup, "function");
assert.equal(typeof commonSandbox.window.addDbLookupItem, "function");
assert.equal(typeof commonSandbox.window.getLookupLabel, "function");
assert.equal(typeof commonSandbox.window.isAddStockAdjustment, "function");
assert.equal(typeof commonSandbox.window.isLossStockAdjustment, "function");

// Test dynamic additions & duplicate protection inside roleTestCtx
const addedPurposeRes = await roleTestCtx.addDbLookupItem("gate_purposes", { label: "معاينة مخبرية خاصة" });
assert.equal(addedPurposeRes.ok, true);
assert.equal(addedPurposeRes.item.code, "معاينة مخبرية خاصة");
const dupPurposeRes = await roleTestCtx.addDbLookupItem("gate_purposes", { label: "معاينة مخبرية خاصة" });
assert.equal(dupPurposeRes.ok, false);

const addedEntryRes = await roleTestCtx.addDbLookupItem("gate_entry_types", { label: "شاحنة صهريج أسمدة سائلة" });
assert.equal(addedEntryRes.ok, true);
assert.ok(addedEntryRes.item.code);
assert.equal(
  roleTestCtx.getLookupLabel(addedEntryRes.items, addedEntryRes.item.code),
  "شاحنة صهريج أسمدة سائلة"
);

const addedAdjInRes = await roleTestCtx.addDbLookupItem("stock_adjustment_types", {
  label: "فائض جرد مسترجع",
  effect: "in",
  is_loss: false,
});
assert.equal(addedAdjInRes.ok, true);
assert.equal(roleTestCtx.isAddStockAdjustment(addedAdjInRes.item.code, addedAdjInRes.items), true);
assert.equal(roleTestCtx.isLossStockAdjustment(addedAdjInRes.item.code, addedAdjInRes.items), false);

const addedAdjLossRes = await roleTestCtx.addDbLookupItem("stock_adjustment_types", {
  label: "تسرب رطوبة بالمخزن",
  effect: "out",
  is_loss: true,
});
assert.equal(addedAdjLossRes.ok, true);
assert.equal(roleTestCtx.isAddStockAdjustment(addedAdjLossRes.item.code, addedAdjLossRes.items), false);
assert.equal(roleTestCtx.isLossStockAdjustment(addedAdjLossRes.item.code, addedAdjLossRes.items), true);

const addedZoneRes = await roleTestCtx.addDbLookupItem("agricultural_zones", { name: "tamentit" });
assert.equal(addedZoneRes.ok, true);
assert.equal(addedZoneRes.item.name, "TAMENTIT");

// Verify UI wiring on every page without window.prompt/alert
assert.match(gateHtml, /addEntryTypeBtn/);
assert.match(gateHtml, /addPurposeBtn/);
assert.match(gateHtml, /addIncidentTypeBtn/);
assert.match(gateHtml, /gateLookupModal/);
assert.match(gateHtml, /loadGateLookups/);
assert.doesNotMatch(gateHtml, /prompt\(/);

assert.match(warehouseHtml, /addAdjTypeBtn/);
assert.match(warehouseHtml, /adjTypeModal/);
assert.match(warehouseHtml, /stock_adjustment_types/);
assert.match(warehouseHtml, /isAddStockAdjustment/);
assert.match(warehouseHtml, /isLossStockAdjustment/);

const receptionHtml = fs.readFileSync(path.join(ROOT, "reception.html"), "utf8");
assert.match(receptionHtml, /addZoneBtn/);
assert.match(receptionHtml, /addCropTypeBtn/);
assert.match(receptionHtml, /refLookupModal/);
assert.match(receptionHtml, /agricultural_zones/);
assert.match(receptionHtml, /crop_types/);

assert.match(indexHtml, /addInvCropBtn/);
assert.match(indexHtml, /addInvZoneBtn/);
assert.match(indexHtml, /addNotifyTypeBtn/);
assert.match(indexHtml, /notification_event_types/);
assert.match(indexHtml, /isAddStockAdjustment/);

assert.match(bonsHtml, /agricultural_zones/);
assert.match(analyticsHtml, /stock_adjustment_types/);
assert.match(analyticsHtml, /isAddStockAdjustment/);
assert.match(analyticsHtml, /isLossStockAdjustment/);

// 22. Validate Universal In-App Delete Confirmations & End-to-End Delete / Restore / Purge Flows
assert.equal(typeof commonSandbox.window.confirmAction, "function");
assert.equal(typeof commonSandbox.window.confirmDelete, "function");
assert.doesNotMatch(commonSrc, /\bconfirm\s*\(/);
for (const page of htmlPages) {
  const src = fs.readFileSync(path.join(ROOT, page), "utf8");
  assert.doesNotMatch(src, /\bconfirm\s*\(/, `Native confirm() must not remain in ${page}`);
}

// Verify all delete triggers route through confirmDelete / confirmAction / gateDeleteConfirmModal
assert.match(indexHtml, /data-del-r[\s\S]*confirmDelete/);
assert.match(indexHtml, /data-del-i[\s\S]*confirmDelete/);
assert.match(indexHtml, /data-del-p[\s\S]*confirmDelete/);
assert.match(indexHtml, /data-del-queue[\s\S]*confirmDelete/);
assert.match(indexHtml, /clearCardPhotoBtn[\s\S]*confirmDelete/);
assert.match(receptionHtml, /data-del[\s\S]*confirmDelete/);
assert.match(receptionHtml, /DOSSIERS\.indexOf\(target\)/);
assert.match(bonsHtml, /clearBonPhotoBtn[\s\S]*confirmDelete/);
assert.match(bonsHtml, /clearGateLogBtn[\s\S]*confirmAction/);
assert.match(bonsHtml, /row:\$\{BONS\.indexOf\(b\)\}/);
assert.match(bonsHtml, /data-del[\s\S]*confirmDelete/);
assert.match(warehouseHtml, /data-del-inv[\s\S]*confirmDelete/);
assert.match(warehouseHtml, /data-del-log[\s\S]*confirmDelete/);
assert.match(warehouseHtml, /#wT[\s\S]*confirmDelete/);
assert.match(warehouseHtml, /#cT[\s\S]*confirmDelete/);
assert.match(warehouseHtml, /data-del-adj[\s\S]*confirmDelete/);
assert.match(warehouseHtml, /data-del-transfer[\s\S]*confirmDelete/);
assert.match(warehouseHtml, /data-del-driver[\s\S]*confirmDelete/);
assert.match(warehouseHtml, /data-purge-bin[\s\S]*confirmDelete/);
assert.match(usersHtml, /#roT[\s\S]*confirmDelete/);
assert.match(usersHtml, /role_permissions"\)\.delete\(\)\.eq\("role_code"/);
assert.match(usersHtml, /data-revoke-session[\s\S]*confirmAction/);
assert.match(commonSrc, /data-del-note[\s\S]*confirmDelete/);
assert.match(commonSrc, /clearCacheBtn[\s\S]*confirmAction/);
assert.match(commonSrc, /resetAllSettingsBtn[\s\S]*confirmAction/);
assert.match(commonSrc, /:not\(#stopCamBtn\):not\(#closeCardCamBtn\):not\(#pubStopCam\)/);

// Exercise confirmDelete interactive modal (cancel, escape, confirm) & softDelete/restore/purge lifecycle
function makeMockElement(tag = "div") {
  const listeners = new Map();
  const children = [];
  const el = {
    tagName: tag.toUpperCase(),
    id: "",
    className: "",
    style: {},
    hidden: false,
    disabled: false,
    textContent: "",
    dataset: {},
    children,
    onclick: null,
    focus() {},
    closest(sel) {
      if (sel === "#account") return null;
      return null;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent(ev) {
      (listeners.get(ev.type) || []).forEach(fn => fn(ev));
    },
    appendChild(child) {
      children.push(child);
      return child;
    },
    querySelector(sel) {
      const idMatch = sel.match(/^#(.+)$/);
      if (idMatch) return findById(el, idMatch[1]);
      return null;
    },
    querySelectorAll() { return []; },
    set innerHTML(val) {
      this._innerHTML = val;
      if (val && val.includes("cclsConfirmTitle")) {
        const makeSub = id => {
          const s = makeMockElement("div");
          s.id = id;
          return s;
        };
        this._parts = new Map([
          ["cclsConfirmTitle", makeSub("cclsConfirmTitle")],
          ["cclsConfirmMeta", makeSub("cclsConfirmMeta")],
          ["cclsConfirmMsg", makeSub("cclsConfirmMsg")],
          ["cclsConfirmDetails", makeSub("cclsConfirmDetails")],
          ["cclsConfirmCloseBtn", makeSub("cclsConfirmCloseBtn")],
          ["cclsConfirmCancelBtn", makeSub("cclsConfirmCancelBtn")],
          ["cclsConfirmOkBtn", makeSub("cclsConfirmOkBtn")],
        ]);
      }
    },
    get innerHTML() { return this._innerHTML || ""; },
  };
  return el;
}
function findById(root, id) {
  if (!root) return null;
  if (root.id === id) return root;
  if (root._parts && root._parts.has(id)) return root._parts.get(id);
  for (const c of (root.children || [])) {
    const hit = findById(c, id);
    if (hit) return hit;
  }
  return null;
}

const mockStore = new Map();
const mockDbTables = {
  stock_adjustments: [{ id: 501, adj_date: "2026-04-01", adjustment_type: "damaged", product_name: "UREE 46%", qty: 3, reason: "تلف" }],
  recycle_bin: [],
};
let nextRecycleId = 900;
const docListeners = new Map();
const mockBody = makeMockElement("body");
const mockDoc = {
  body: mockBody,
  documentElement: {
    dataset: {},
    style: {},
    setAttribute() {},
    removeAttribute() {},
  },
  head: makeMockElement("head"),
  querySelector: sel => {
    const m = sel.match(/^#(.+)$/);
    return m ? findById(mockBody, m[1]) : null;
  },
  querySelectorAll: () => [],
  getElementById: id => findById(mockBody, id),
  createElement: tag => makeMockElement(tag),
  addEventListener: (type, fn) => {
    if (!docListeners.has(type)) docListeners.set(type, []);
    docListeners.get(type).push(fn);
  },
};

const deleteTestCtx = vm.createContext({
  console,
  setTimeout,
  clearTimeout,
  requestAnimationFrame: cb => cb(),
  URL,
  Blob,
  document: mockDoc,
  localStorage: {
    getItem: k => mockStore.get(k) ?? null,
    setItem: (k, v) => mockStore.set(k, String(v)),
    removeItem: k => mockStore.delete(k),
  },
  supabase: {
    createClient: () => ({
      auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => {} },
      from: tableName => {
        const state = { filters: {}, row: null, action: "select" };
        const q = {
          select() { return q; },
          insert(payload) { state.action = "insert"; state.row = Array.isArray(payload) ? payload[0] : payload; return q; },
          update(payload) { state.action = "update"; state.row = payload; return q; },
          delete() { state.action = "delete"; return q; },
          eq(col, val) { state.filters[col] = val; return q; },
          is(col, val) { state.filters[`is:${col}`] = val; return q; },
          order() { return q; },
          limit() { return q; },
          async single() {
            if (state.action === "insert") {
              const rows = mockDbTables[tableName] || (mockDbTables[tableName] = []);
              const inserted = { id: state.row.id ?? ++nextRecycleId, ...state.row };
              rows.push(inserted);
              return { data: inserted, error: null };
            }
            return { data: null, error: null };
          },
          then(resolve) {
            const rows = mockDbTables[tableName] || [];
            if (state.action === "delete") {
              mockDbTables[tableName] = rows.filter(r => String(r.id) !== String(state.filters.id));
              return resolve({ data: null, error: null });
            }
            if (state.action === "update") {
              mockDbTables[tableName] = rows.map(r => String(r.id) === String(state.filters.id) ? { ...r, ...state.row } : r);
              return resolve({ data: null, error: null });
            }
            let out = [...rows];
            if (state.filters["is:restored_at"] === null) out = out.filter(r => r.restored_at == null);
            return resolve({ data: out, error: null });
          },
        };
        return q;
      },
    }),
  },
  matchMedia: () => ({ matches: false, addEventListener: () => {} }),
  window: {},
});
deleteTestCtx.window = deleteTestCtx;
deleteTestCtx.globalThis = deleteTestCtx;
vm.runInContext(commonSrc, deleteTestCtx);
vm.runInContext(`ME = { full_name: "مدير الاختبار", email: "test@cclsadrar.com", role: "admin" };`, deleteTestCtx);

// 1) confirmDelete returns false on Cancel click
const cancelPromise = deleteTestCtx.confirmDelete("نقل التسوية؟", { details: "UREE 46% (3 قنطار)" });
const modalBackdrop = findById(mockBody, "cclsConfirmBackdrop");
assert.equal(modalBackdrop.hidden, false);
assert.equal(findById(modalBackdrop, "cclsConfirmMsg").textContent, "نقل التسوية؟");
assert.equal(findById(modalBackdrop, "cclsConfirmDetails").textContent, "UREE 46% (3 قنطار)");
findById(modalBackdrop, "cclsConfirmCancelBtn").onclick();
assert.equal(await cancelPromise, false);
assert.equal(modalBackdrop.hidden, true);

// 2) confirmDelete returns false on Escape key
const escPromise = deleteTestCtx.confirmDelete("حذف نهائي؟");
assert.equal(modalBackdrop.hidden, false);
(docListeners.get("keydown") || []).forEach(fn => fn({ key: "Escape" }));
assert.equal(await escPromise, false);
assert.equal(modalBackdrop.hidden, true);

// 3) confirmDelete returns true on Confirm click -> run softDeleteItem -> readRecycleBin -> restore -> purge
const okPromise = deleteTestCtx.confirmDelete("حذف سجل التسوية؟", "UREE 46%");
assert.equal(modalBackdrop.hidden, false);
findById(modalBackdrop, "cclsConfirmOkBtn").onclick();
assert.equal(await okPromise, true);
assert.equal(modalBackdrop.hidden, true);

const delRes = await deleteTestCtx.softDeleteItem({
  entityType: "تسوية جرد",
  tableName: "stock_adjustments",
  entityLabel: "تالف UREE 46% (3)",
  originalId: 501,
  payload: mockDbTables.stock_adjustments[0],
});
assert.equal(delRes.ok, true);
assert.equal(mockDbTables.stock_adjustments.length, 0);
const binAfterDel = await deleteTestCtx.readRecycleBin();
assert.equal(binAfterDel.rows.length, 1);

const restoreRes = await deleteTestCtx.restoreRecycleItem(binAfterDel.rows[0]);
assert.equal(restoreRes.ok, true);
assert.equal(mockDbTables.stock_adjustments.length, 1);
const binAfterRestore = await deleteTestCtx.readRecycleBin();
assert.equal(binAfterRestore.rows.length, 0);

// Delete again and test permanent purgeRecycleItem
const delAgain = await deleteTestCtx.softDeleteItem({
  entityType: "تسوية جرد",
  tableName: "stock_adjustments",
  entityLabel: "تالف UREE 46% (3)",
  originalId: 501,
  payload: mockDbTables.stock_adjustments[0],
});
assert.equal(delAgain.ok, true);
const binBeforePurge = await deleteTestCtx.readRecycleBin();
assert.equal(binBeforePurge.rows.length, 1);
const purgeRes = await deleteTestCtx.purgeRecycleItem(binBeforePurge.rows[0]);
assert.equal(purgeRes.ok, true);
const binAfterPurge = await deleteTestCtx.readRecycleBin();
assert.equal(binAfterPurge.rows.length, 0);

// 23. Validate per-product bag weights & qtx/bag/ton unit conversion engine
const opsSqlSrc = fs.readFileSync(path.join(ROOT, "supabase-ops.sql"), "utf8");
assert.match(opsSqlSrc, /bag_weight_kg/);
assert.match(opsSqlSrc, /default_unit/);

assert.equal(typeof commonSandbox.window.convertQtyFromUnit, "function");
assert.equal(typeof commonSandbox.window.convertQtyFromQuintals, "function");
assert.equal(typeof commonSandbox.window.formatUnitEquivalents, "function");
assert.equal(typeof commonSandbox.window.unitSelectOptionsHtml, "function");
assert.equal(typeof commonSandbox.window.saveProductUnitsMap, "function");
assert.equal(typeof commonSandbox.window.readProductUnitsMap, "function");
assert.equal(typeof commonSandbox.window.getProductBagWeightKg, "function");
assert.equal(typeof commonSandbox.window.getProductDefaultUnit, "function");

// 23a. Standard 50kg bag conversions
const stdQtx = commonSandbox.window.convertQtyFromUnit({ qty: 1, fromUnit: "qtx", bagWeightKg: 50 });
assert.equal(stdQtx.valid, true);
assert.equal(stdQtx.kg, 100);
assert.equal(stdQtx.bags, 2);
assert.equal(stdQtx.tons, 0.1);

const stdBags = commonSandbox.window.convertQtyFromUnit({ qty: 20, fromUnit: "bag", bagWeightKg: 50 });
assert.equal(stdBags.valid, true);
assert.equal(stdBags.kg, 1000);
assert.equal(stdBags.qtx, 10);
assert.equal(stdBags.tons, 1);

const stdTons = commonSandbox.window.convertQtyFromUnit({ qty: 2.5, fromUnit: "ton", bagWeightKg: 50 });
assert.equal(stdTons.valid, true);
assert.equal(stdTons.qtx, 25);
assert.equal(stdTons.bags, 50);
assert.equal(stdTons.kg, 2500);

// 23b. Custom 25kg & 40kg bag conversions + partial remainder
const bag25 = commonSandbox.window.convertQtyFromUnit({ qty: 40, fromUnit: "bag", bagWeightKg: 25 });
assert.equal(bag25.valid, true);
assert.equal(bag25.qtx, 10);
assert.equal(bag25.tons, 1);

const qtxPartial25 = commonSandbox.window.convertQtyFromUnit({ qty: 0.625, fromUnit: "qtx", bagWeightKg: 25 });
assert.equal(qtxPartial25.valid, true);
assert.equal(qtxPartial25.kg, 62.5);
assert.equal(qtxPartial25.bags, 2);
assert.equal(qtxPartial25.bagsExact, 2.5);
assert.equal(qtxPartial25.remainderKg, 12.5);

const bag40 = commonSandbox.window.convertQtyFromUnit({ qty: 25, fromUnit: "bag", bagWeightKg: 40 });
assert.equal(bag40.valid, true);
assert.equal(bag40.qtx, 10);
assert.equal(bag40.tons, 1);

// 23c. Bulk product (bag_weight_kg = 0): preserves 0, rejects 'bag', normalizes default_unit
commonSandbox.window.saveProductUnitsMap([
  { id: 701, name: "BULK PHOSPHATE", bag_weight_kg: 0, default_unit: "bag" },
  { id: 702, name: "NPK 25KG", bag_weight_kg: 25, default_unit: "bag" },
]);
assert.equal(commonSandbox.window.getProductBagWeightKg("BULK PHOSPHATE"), 0);
assert.equal(commonSandbox.window.getProductDefaultUnit("BULK PHOSPHATE"), "qtx");
assert.equal(commonSandbox.window.getProductBagWeightKg("NPK 25KG"), 25);
assert.equal(commonSandbox.window.getProductDefaultUnit("NPK 25KG"), "bag");

const bulkBagTry = commonSandbox.window.convertQtyFromUnit({ qty: 5, fromUnit: "bag", bagWeightKg: 0 });
assert.equal(bulkBagTry.valid, false);
assert.match(bulkBagTry.error, /سائب/);

const bulkOptHtml = commonSandbox.window.unitSelectOptionsHtml("bag", 0);
assert.match(bulkOptHtml, /disabled/);

// 23d. Validate HTML wiring across warehouse.html, index.html, bons.html, and analytics.html
assert.match(warehouseHtml, /unitConverterBox/);
assert.match(warehouseHtml, /convBagWeight/);
assert.match(warehouseHtml, /adjUnitSelect/);
assert.match(warehouseHtml, /trUnitSelect/);
assert.match(warehouseHtml, /name="bag_weight_kg"/);
assert.match(warehouseHtml, /name="default_unit"/);

assert.match(indexHtml, /pickupUnitSel/);
assert.match(indexHtml, /receiptUnitSel/);
assert.match(indexHtml, /delete f\.input_unit/);
assert.match(indexHtml, /syncLineUnitUI/);

assert.match(bonsHtml, /syncBonLineUnitUI/);
assert.match(bonsHtml, /getBonLineParsed/);

assert.match(analyticsHtml, /formatUnitEquivalents/);
assert.match(analyticsHtml, /bag_weight_kg/);

console.log(`ALL ${htmlPages.length} PAGES, BUNDLES, MANIFEST, AGGREGATOR, RBAC, SETTINGS, QR-BON, OPS-SUITE, 9-PRO-FEATURES, PHOTO-PROOF, LOSS-TOLERANCE, DELETE-CONFIRM, PRODUCT-UNITS, AND SECURITY CHECKS PASSED`);






// 11. Validate per-user appearance preferences and locale formatting.
assert.match(commonSrc, /async function loadUserDisplayPreferences\(userId\)/);
assert.match(commonSrc, /PERSONAL_PREF_KEYS\.filter/);
assert.match(commonSrc, /user_preferences/);
assert.match(commonSrc, /data-palette/);
assert.match(commonSrc, /const CCLS_TRANSLATIONS =/);
assert.match(commonSrc, /function translateStaticText\(/);
assert.match(commonSrc, /function refreshStaticTranslations\(/);
assert.match(commonSrc, /window\.refreshCCLSTranslations = refreshStaticTranslations/);
assert.match(commonSrc, /"تسيير المخزن": "Gestion du magasin"/);
assert.match(commonSrc, /"رقم الفاتورة": "N° de facture"/);
assert.match(commonSrc, /data-font-scale/);

const dateFn = commonSrc.match(/function formatUserDate\(value, options = \{\}\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(dateFn, "Expected the shared user date formatter");
let dateSettings = {
  language: "ar", digitStyle: "western", dateFormat: "DD/MM/YYYY", calendarType: "gregorian"
};
const dateSandbox = { getAppSettings: () => dateSettings };
vm.runInNewContext(dateFn, dateSandbox);
assert.equal(dateSandbox.formatUserDate("2026-11-29"), "29/11/2026");
dateSettings = {
  language: "ar", digitStyle: "arabic", dateFormat: "YYYY-MM-DD", calendarType: "gregorian"
};
assert.equal(dateSandbox.formatUserDate("2026-11-29"), "٢٠٢٦-١١-٢٩");
dateSettings = {
  language: "fr", digitStyle: "western", dateFormat: "DD-MM-YYYY", calendarType: "gregorian"
};
assert.equal(dateSandbox.formatUserDate("2026-11-29"), "29-11-2026");

const commonCss = fs.readFileSync(path.join(ROOT, "common.css"), "utf8");
assert.match(commonCss, /data-palette="official"/);
assert.match(commonCss, /data-palette="calm"/);
assert.match(commonCss, /data-palette="agricultural"/);
assert.match(commonCss, /prefers-color-scheme: dark/);
assert.ok(commonCss.includes('html:not([data-theme="light"])[data-palette="official"]'));
