import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CheckSquare,
  Download,
  FileText,
  Search,
  Sprout,
  Square,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { jsPDF } from "jspdf";
import type {
  KharchSummary,
  SavedScanRecord,
  SupportedLanguage,
} from "../types/kisan";
import {
  TRANSLATIONS,
  formatDateTime,
  formatNum,
  formatShortDate,
  getLocaleCode,
  translateSeverity,
} from "../i18n/translations";

interface FieldImpactViewProps {
  language: SupportedLanguage;
  records: SavedScanRecord[];
  onDeleteRecord: (id: string) => void;
  onToggleTreatmentDone: (id: string) => void;
  onStartNewScan: () => void;
  kharchSummary?: KharchSummary;
  onOpenKharchTracker?: () => void;
}

type SeverityFilter = "All" | "Healthy" | "Low" | "Moderate" | "High";

/**
 * jsPDF's built-in Helvetica font supports Latin/ASCII cleanly.
 * If a scan was saved in Devanagari Hindi, fall back gracefully to ASCII/scientific name
 * so PDF rows never render garbled boxes.
 */
function pdfSafeAscii(text: string, fallback: string): string {
  const cleaned = text.replace(/[^\x20-\x7E]/g, "").trim();
  return cleaned.length >= 2 ? cleaned : fallback;
}

export function FieldImpactView({
  language,
  records,
  onDeleteRecord,
  onToggleTreatmentDone,
  onStartNewScan,
  kharchSummary,
  onOpenKharchTracker,
}: FieldImpactViewProps) {
  const t = TRANSLATIONS[language];
  const locale = getLocaleCode(language);

  const [search, setSearch] = useState<string>("");
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("All");
  const [beforeId, setBeforeId] = useState<string>("");
  const [afterId, setAfterId] = useState<string>("");

  const totals = useMemo(() => {
    return records.reduce(
      (acc, rec) => {
        const impact = rec.diagnosis.sustainabilityImpact;
        const acres = rec.acreage || 1;
        acc.waterLiters += Math.round(impact.waterSavedLitersPerAcre * acres);
        acc.pesticideGrams += Math.round(
          impact.chemicalPesticideAvoidedGramsPerAcre * acres
        );
        acc.incomeInr += Math.round(
          impact.estimatedIncomeProtectedInrPerAcre * acres
        );
        acc.co2Kg += Math.round(impact.co2eAvoidedKgPerAcre * acres);
        acc.totalAcres += acres;
        return acc;
      },
      {
        waterLiters: 0,
        pesticideGrams: 0,
        incomeInr: 0,
        co2Kg: 0,
        totalAcres: 0,
      }
    );
  }, [records]);

  const chartData = useMemo(() => {
    return [...records]
      .reverse()
      .slice(-8)
      .map((rec, idx) => {
        const imp = rec.diagnosis.sustainabilityImpact;
        const acres = rec.acreage || 1;
        const labelDate = new Date(rec.scannedAt).toLocaleDateString(locale, {
          day: "2-digit",
          month: "short",
        });
        return {
          name: `${rec.diagnosis.cropName.split(" ")[0]} (${idx + 1})`,
          date: labelDate,
          moneySaved: Math.round(imp.estimatedIncomeProtectedInrPerAcre * acres),
          waterSaved: Math.round(imp.waterSavedLitersPerAcre * acres),
          chemicalsReduced: Math.round(
            imp.chemicalPesticideAvoidedGramsPerAcre * acres
          ),
        };
      });
  }, [records, locale]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (
        severityFilter !== "All" &&
        rec.diagnosis.severity !== severityFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        rec.diagnosis.cropName.toLowerCase().includes(q) ||
        rec.diagnosis.conditionName.toLowerCase().includes(q) ||
        rec.location.toLowerCase().includes(q)
      );
    });
  }, [records, search, severityFilter]);

  const beforeRecord = useMemo(() => {
    if (records.length < 2) return null;
    if (beforeId) {
      const found = records.find((r) => r.id === beforeId);
      if (found) return found;
    }
    return records[records.length - 1];
  }, [records, beforeId]);

  const afterRecord = useMemo(() => {
    if (records.length < 2) return null;
    if (afterId) {
      const found = records.find((r) => r.id === afterId);
      if (found) return found;
    }
    return records[0];
  }, [records, afterId]);

  function exportCsv() {
    if (records.length === 0) return;
    const headers = t.csvHeaders;
    const rows = records.map((r) => {
      const imp = r.diagnosis.sustainabilityImpact;
      const a = r.acreage || 1;
      return [
        formatDateTime(r.scannedAt, language),
        r.location,
        r.diagnosis.cropName,
        r.diagnosis.conditionName,
        translateSeverity(r.diagnosis.severity, language),
        r.diagnosis.confidencePercent,
        a,
        Math.round(imp.estimatedIncomeProtectedInrPerAcre * a),
        Math.round(imp.waterSavedLitersPerAcre * a),
        Math.round(imp.chemicalPesticideAvoidedGramsPerAcre * a),
        Math.round(imp.co2eAvoidedKgPerAcre * a),
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",");
    });
    // UTF-8 BOM ensures Hindi Devanagari opens cleanly in Excel & Sheets
    const csv = "\uFEFF" + [headers.map((h) => `"${h}"`).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kisanvision-impact-report-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    if (records.length === 0) return;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const margin = 42;
    let y = 50;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.setTextColor(21, 105, 63);
    doc.text(pdfSafeAscii(t.pdfTitle, "KisanVision - Sustainability Report"), margin, y);

    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(74, 90, 79);
    doc.text(
      `${pdfSafeAscii(t.pdfGenerated, "Generated")}: ${new Date().toLocaleString("en-IN")} | ${pdfSafeAscii(t.pdfTotalScans, "Total Scans")}: ${records.length} | ${pdfSafeAscii(t.pdfMonitoredArea, "Area")}: ${totals.totalAcres.toFixed(1)} acres`,
      margin,
      y
    );

    y += 22;
    doc.setDrawColor(212, 235, 217);
    doc.setFillColor(242, 250, 245);
    doc.roundedRect(margin, y, 510, 62, 6, 6, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(20, 31, 23);
    doc.text(
      `Money Saved: INR ${totals.incomeInr.toLocaleString("en-IN")}`,
      margin + 14,
      y + 24
    );
    doc.text(
      `Water Saved: ${totals.waterLiters.toLocaleString("en-IN")} L`,
      margin + 270,
      y + 24
    );
    doc.text(
      `Chemicals Reduced: ${totals.pesticideGrams.toLocaleString("en-IN")} g`,
      margin + 14,
      y + 46
    );
    doc.text(
      `CO2e Avoided: ${totals.co2Kg.toLocaleString("en-IN")} kg`,
      margin + 270,
      y + 46
    );

    y += 88;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(20, 31, 23);
    doc.text(pdfSafeAscii(t.pdfScanHistory, "Scan History"), margin, y);
    y += 16;

    doc.setFontSize(9);
    doc.setTextColor(74, 90, 79);
    doc.text("Date", margin, y);
    doc.text("Crop & Diagnosis", margin + 88, y);
    doc.text("Severity", margin + 275, y);
    doc.text("Water (L)", margin + 350, y);
    doc.text("Saved (INR)", margin + 430, y);
    y += 8;
    doc.line(margin, y, margin + 510, y);
    y += 16;

    doc.setFont("helvetica", "normal");
    doc.setTextColor(20, 31, 23);

    for (const r of records) {
      if (y > 760) {
        doc.addPage();
        y = 50;
      }
      const imp = r.diagnosis.sustainabilityImpact;
      const a = r.acreage || 1;
      const dateStr = new Date(r.scannedAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "2-digit",
      });
      const fallbackDiag = r.diagnosis.scientificName || "Crop Diagnosis";
      const safeCrop = pdfSafeAscii(r.diagnosis.cropName, "Crop");
      const safeCond = pdfSafeAscii(r.diagnosis.conditionName, fallbackDiag);
      const label = `${safeCrop} - ${safeCond}`.slice(0, 34);
      doc.text(dateStr, margin, y);
      doc.text(label, margin + 88, y);
      doc.text(
        `${r.diagnosis.severity} (${r.diagnosis.confidencePercent}%)`,
        margin + 275,
        y
      );
      doc.text(
        `${Math.round(imp.waterSavedLitersPerAcre * a).toLocaleString("en-IN")}`,
        margin + 350,
        y
      );
      doc.text(
        `INR ${Math.round(imp.estimatedIncomeProtectedInrPerAcre * a).toLocaleString("en-IN")}`,
        margin + 430,
        y
      );
      y += 18;
    }

    doc.save(`kisanvision-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  function filterTabLabel(lvl: SeverityFilter): string {
    if (lvl === "All") return t.filterAll;
    return translateSeverity(lvl, language);
  }

  return (
    <div className="space-y-6">
      {/* Header + CSV & PDF Export Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141F17] [text-wrap:balance]">
            {t.impactHeading}
          </h1>
          <p className="text-sm text-[#4A5A4F] mt-1">{t.impactSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={records.length === 0}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#141F17] bg-white border border-[#CFE0D5] rounded-xl hover:bg-[#F2FAF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#15693F]" />
            {t.exportCsvBtn}
          </button>
          <button
            type="button"
            onClick={exportPdf}
            disabled={records.length === 0}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            {t.exportPdfBtn}
          </button>
        </div>
      </div>

      {/* Cumulative KPI Strip */}
      <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#EBF2ED]">
          <h2 className="text-sm font-semibold text-[#141F17]">
            {t.totalImpactTitle}
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#4A5A4F]">
            {formatNum(records.length, language)}{" "}
            {records.length === 1 ? t.scanSingular : t.scanPlural} ·{" "}
            {totals.totalAcres.toFixed(1)} {t.acresLabel}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pt-4">
          <div>
            <p className="text-xs text-[#5E7064]">{t.moneySavedLabel}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#15693F] mt-1">
              ₹{formatNum(totals.incomeInr, language)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5E7064]">{t.waterSavedLabel}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#141F17] mt-1">
              {formatNum(totals.waterLiters, language)} L
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5E7064]">{t.chemicalsCutLabel}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#141F17] mt-1">
              {formatNum(totals.pesticideGrams, language)} g
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5E7064]">{t.co2AvoidedLabel}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#141F17] mt-1">
              {formatNum(totals.co2Kg, language)} kg
            </p>
          </div>
        </div>
      </section>

      {/* Connected Kharch-Munafa Financial Summary */}
      {kharchSummary && (
        <section className="bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#15693F] flex items-center gap-2">
              <Wallet className="w-4 h-4 shrink-0" />
              {t.kharchLinkedImpactTitle}
            </h2>
            <p className="text-xs text-[#2C3B31]">{t.kharchLinkedImpactDesc}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs sm:text-sm">
              <span>
                {t.kharchTotalExpense}:{" "}
                <strong className="font-mono text-[#B45309]">
                  ₹{formatNum(kharchSummary.totalExpense, language)}
                </strong>
              </span>
              <span>
                {t.kharchTotalIncome}:{" "}
                <strong className="font-mono text-[#15693F]">
                  ₹{formatNum(kharchSummary.totalIncome, language)}
                </strong>
              </span>
              <span>
                {kharchSummary.netProfit >= 0
                  ? t.kharchNetProfit
                  : t.kharchNetLoss}
                :{" "}
                <strong
                  className={`font-mono ${
                    kharchSummary.netProfit >= 0
                      ? "text-[#15693F]"
                      : "text-[#B91C1C]"
                  }`}
                >
                  {kharchSummary.netProfit >= 0 ? "+" : "-"}₹
                  {formatNum(Math.abs(kharchSummary.netProfit), language)}
                </strong>
              </span>
            </div>
          </div>

          {onOpenKharchTracker && (
            <button
              type="button"
              onClick={onOpenKharchTracker}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] shrink-0 cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              {t.openKharchTrackerBtn}
            </button>
          )}
        </section>
      )}

      {/* Impact Charts */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#141F17]">
                {t.chartMoneyTitle}
              </h2>
              <p className="text-xs text-[#5E7064]">{t.chartMoneySubtitle}</p>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EBF2ED" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#4A5A4F" }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#4A5A4F" }} />
                  <Tooltip
                    formatter={(val) => [
                      `₹${formatNum(Number(val ?? 0), language)}`,
                      t.moneySavedLabel,
                    ]}
                  />
                  <Bar
                    dataKey="moneySaved"
                    name={t.moneySavedLabel}
                    fill="#15693F"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#141F17]">
                {t.chartResourcesTitle}
              </h2>
              <p className="text-xs text-[#5E7064]">
                {t.chartResourcesSubtitle}
              </p>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EBF2ED" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#4A5A4F" }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#4A5A4F" }} />
                  <Tooltip />
                  <Bar
                    dataKey="waterSaved"
                    name={`${t.waterSavedLabel} (L)`}
                    fill="#1D8A56"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="chemicalsReduced"
                    name={`${t.chemicalsCutLabel} (g)`}
                    fill="#B45309"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* Before / After Scan Comparison History */}
      {records.length >= 2 && beforeRecord && afterRecord && (
        <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#141F17]">
                {t.beforeAfterTitle}
              </h2>
              <p className="text-xs text-[#5E7064]">{t.beforeAfterSubtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                aria-label={t.beforeScanLabel}
                value={beforeRecord.id}
                onChange={(e) => setBeforeId(e.target.value)}
                className="px-2.5 py-1.5 bg-[#F7FCF9] border border-[#CFE0D5] rounded-lg text-[#141F17]"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {t.beforeScanLabel}: {r.diagnosis.cropName} (
                    {translateSeverity(r.diagnosis.severity, language)})
                  </option>
                ))}
              </select>
              <ArrowRight className="w-4 h-4 text-[#15693F]" />
              <select
                aria-label={t.afterScanLabel}
                value={afterRecord.id}
                onChange={(e) => setAfterId(e.target.value)}
                className="px-2.5 py-1.5 bg-[#F7FCF9] border border-[#CFE0D5] rounded-lg text-[#141F17]"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {t.afterScanLabel}: {r.diagnosis.cropName} (
                    {translateSeverity(r.diagnosis.severity, language)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { tag: t.beforeTag, rec: beforeRecord },
              { tag: t.afterTag, rec: afterRecord },
            ].map(({ tag, rec }) => (
              <div
                key={tag}
                className="p-4 rounded-xl bg-[#F7FCF9] border border-[#DCE7DF] flex items-center gap-4"
              >
                <img
                  src={rec.imageUrl}
                  alt={rec.diagnosis.cropName}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-lg object-cover bg-white border border-[#DCE7DF] shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold text-[#15693F]">{tag}</p>
                  <p className="text-sm font-semibold text-[#141F17] truncate">
                    {rec.diagnosis.conditionName}
                  </p>
                  <p className="text-xs text-[#4A5A4F]">
                    {rec.diagnosis.cropName} ·{" "}
                    <span className="font-semibold">
                      {translateSeverity(rec.diagnosis.severity, language)}
                    </span>{" "}
                    ·{" "}
                    <span className="font-mono tabular-nums">
                      {rec.diagnosis.confidencePercent}% {t.sureWord}
                    </span>
                  </p>
                  <p className="text-xs font-mono text-[#5E7064] tabular-nums">
                    {formatDateTime(rec.scannedAt, language)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Field Log Table */}
      <section className="bg-white border border-[#DCE7DF] rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#EBF2ED] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2FAF5] rounded-lg w-fit">
            {(
              ["All", "Healthy", "Low", "Moderate", "High"] as SeverityFilter[]
            ).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSeverityFilter(lvl)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  severityFilter === lvl
                    ? "bg-[#15693F] text-white"
                    : "text-[#3F5346] hover:text-[#141F17]"
                }`}
              >
                {filterTabLabel(lvl)}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#647469] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.filterSearchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#CFE0D5] rounded-lg text-[#141F17] placeholder:text-[#849689] focus:outline-none focus:ring-2 focus:ring-[#15693F]/25 focus:border-[#15693F]"
            />
          </div>
        </div>

        {records.length === 0 ? (
          <div className="px-6 py-14 text-center max-w-md mx-auto">
            <Sprout className="w-9 h-9 text-[#15693F] mx-auto mb-3" />
            <h3 className="text-base font-semibold text-[#141F17]">
              {t.emptyLogTitle}
            </h3>
            <p className="text-sm text-[#4A5A4F] mt-1">{t.emptyLogDesc}</p>
            <button
              type="button"
              onClick={onStartNewScan}
              className="mt-5 min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.firstScanBtn}
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[#5E7064]">
            {t.noFilterMatch}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EBF2ED] bg-[#F7FCF9] text-xs font-semibold text-[#4A5A4F]">
                  <th className="py-3 px-5">{t.colCropDiagnosis}</th>
                  <th className="py-3 px-4">{t.colLocationDate}</th>
                  <th className="py-3 px-4">{t.colSeverity}</th>
                  <th className="py-3 px-4">{t.colTreatmentStatus}</th>
                  <th className="py-3 px-4 text-right">{t.moneySavedLabel}</th>
                  <th className="py-3 px-4 text-right">{t.waterSavedLabel}</th>
                  <th className="py-3 px-4 text-right">
                    {t.chemicalsCutLabel}
                  </th>
                  <th className="py-3 px-4 text-right">{t.colRemove}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBF2ED] text-sm">
                {filtered.map((rec) => {
                  const imp = rec.diagnosis.sustainabilityImpact;
                  const sevClass =
                    rec.diagnosis.severity === "High"
                      ? "text-[#B91C1C]"
                      : rec.diagnosis.severity === "Moderate"
                        ? "text-[#B45309]"
                        : "text-[#15693F]";

                  const rescanDays = rec.diagnosis.rescanAfterDays ?? 7;
                  const scannedMs = new Date(rec.scannedAt).getTime();
                  const dueIso =
                    rec.rescanDueAt ||
                    (Number.isFinite(scannedMs)
                      ? new Date(
                          scannedMs + rescanDays * 24 * 60 * 60 * 1000
                        ).toISOString()
                      : "");
                  const isRescanDue =
                    !rec.diagnosis.isHealthy &&
                    dueIso !== "" &&
                    new Date(dueIso).getTime() <= Date.now();
                  const treatLabel =
                    rec.primaryTreatmentSummary ||
                    rec.diagnosis.organicTreatments?.[0]?.name ||
                    "";

                  return (
                    <tr key={rec.id} className="hover:bg-[#F9FDFA]">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={rec.imageUrl}
                            alt={rec.diagnosis.cropName}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-lg object-cover bg-[#F2FAF5] border border-[#DCE7DF] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#141F17] truncate">
                              {rec.diagnosis.conditionName}
                            </p>
                            <p className="text-xs text-[#5E7064] truncate">
                              {rec.diagnosis.cropName} ·{" "}
                              <span className="font-mono tabular-nums">
                                {rec.diagnosis.confidencePercent}% {t.sureWord}
                              </span>
                            </p>
                            {treatLabel && (
                              <p className="text-[11px] text-[#15693F] truncate mt-0.5 max-w-[230px]">
                                {t.primaryTreatmentLabel}: {treatLabel}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[#4A5A4F]">
                        <p className="font-medium text-[#141F17]">
                          {rec.location}
                        </p>
                        <p className="font-mono tabular-nums text-[#5E7064]">
                          {formatDateTime(rec.scannedAt, language)}
                        </p>
                      </td>
                      <td
                        className={`py-3.5 px-4 whitespace-nowrap text-xs font-semibold ${sevClass}`}
                      >
                        {translateSeverity(rec.diagnosis.severity, language)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleTreatmentDone(rec.id)}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold w-fit px-2 py-1 rounded-md border transition-colors cursor-pointer ${
                              rec.treatmentDone
                                ? "bg-[#EAF7EF] text-[#15693F] border-[#BFE0CB]"
                                : "bg-white text-[#3F5346] border-[#CFE0D5] hover:bg-[#F7FCF9]"
                            }`}
                          >
                            {rec.treatmentDone ? (
                              <CheckSquare className="w-3.5 h-3.5 text-[#15693F]" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-[#5E7064]" />
                            )}
                            <span>
                              {rec.treatmentDone
                                ? t.treatmentDoneLabel
                                : t.markTreatmentDone}
                            </span>
                          </button>

                          {dueIso && !rec.diagnosis.isHealthy && (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                isRescanDue
                                  ? "text-[#B45309] font-semibold"
                                  : "text-[#5E7064]"
                              }`}
                            >
                              <CalendarClock className="w-3 h-3 shrink-0" />
                              {isRescanDue
                                ? t.rescanDueTag
                                : `${t.rescanScheduledPrefix}: ${formatShortDate(
                                    dueIso,
                                    language
                                  )}`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold text-[#15693F]">
                        ₹
                        {formatNum(
                          imp.estimatedIncomeProtectedInrPerAcre * rec.acreage,
                          language
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[#141F17]">
                        {formatNum(
                          imp.waterSavedLitersPerAcre * rec.acreage,
                          language
                        )}{" "}
                        L
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[#141F17]">
                        {formatNum(
                          imp.chemicalPesticideAvoidedGramsPerAcre *
                            rec.acreage,
                          language
                        )}{" "}
                        g
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(rec.id)}
                          aria-label={`${t.colRemove}: ${rec.diagnosis.conditionName}`}
                          className="p-2 text-[#5E7064] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
