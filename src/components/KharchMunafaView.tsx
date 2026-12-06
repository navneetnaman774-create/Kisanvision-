import React, { useMemo, useRef, useState } from "react";
import {
  Check,
  Download,
  FileText,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Share2,
  ShieldAlert,
  Square,
  Trash2,
  Volume2,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { jsPDF } from "jspdf";
import type {
  FarmLocation,
  FarmSeason,
  KharchCategory,
  KharchEntry,
  SupportedLanguage,
} from "../types/kisan";
import { getRegionalCropsForState } from "../data/indiaLocations";
import {
  TRANSLATIONS,
  formatNum,
  getSpeechLocale,
  translateKharchCategory,
  translateSeason,
} from "../i18n/translations";
import { blobToBase64, useVoicePlayback } from "../lib/media";
import { callProtectedApi } from "../lib/apiClient";
import { detectCurrentSeason, parseVoiceExpense } from "../lib/farmFallbacks";

const EXPENSE_CATEGORIES: KharchCategory[] = [
  "seed",
  "fertilizer",
  "pesticide",
  "labour",
  "irrigation",
  "machinery",
  "transport",
  "other",
  "sale_income",
];

const PIE_COLORS = [
  "#15693F",
  "#1D8A56",
  "#2F9E68",
  "#B45309",
  "#D97706",
  "#0F766E",
  "#475569",
  "#64748B",
];

function pdfSafeAscii(text: string, fallback: string): string {
  const cleaned = text.replace(/[^\x20-\x7E]/g, "").trim();
  return cleaned.length >= 2 ? cleaned : fallback;
}

interface KharchMunafaViewProps {
  language: SupportedLanguage;
  location: FarmLocation;
  acreage: number;
  entries: KharchEntry[];
  onAddEntry: (entry: KharchEntry) => void;
  onDeleteEntry: (id: string) => void;
  isOffline: boolean;
}

export function KharchMunafaView({
  language,
  location,
  acreage,
  entries,
  onAddEntry,
  onDeleteEntry,
  isOffline,
}: KharchMunafaViewProps) {
  const t = TRANSLATIONS[language];
  const voice = useVoicePlayback();

  const regionalCrops = useMemo(
    () => getRegionalCropsForState(location.stateCode, language),
    [location.stateCode, language]
  );

  const [category, setCategory] = useState<KharchCategory>("fertilizer");
  const [date, setDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [crop, setCrop] = useState<string>(
    () => regionalCrops[0]?.label ?? "Wheat"
  );
  const [season, setSeason] = useState<FarmSeason>(() => detectCurrentSeason());
  const [amount, setAmount] = useState<string>("");
  const [note, setNote] = useState<string>("");

  const [filterCrop, setFilterCrop] = useState<string>("ALL");
  const [filterSeason, setFilterSeason] = useState<string>("ALL");

  const [listening, setListening] = useState<boolean>(false);
  const [voiceToast, setVoiceToast] = useState<string | null>(null);

  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  function applyParsedVoice(transcript: string) {
    const parsed = parseVoiceExpense(transcript);
    setCategory(parsed.category);
    if (parsed.amount > 0) {
      setAmount(String(parsed.amount));
    }
    setDate(parsed.date);
    setNote(parsed.note);
    setVoiceToast(`${t.kharchVoiceParsedToast} "${transcript}"`);
    setTimeout(() => setVoiceToast(null), 6000);
  }

  function stopVoiceCapture() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    setListening(false);
  }

  async function handleToggleVoiceEntry() {
    if (listening) {
      stopVoiceCapture();
      return;
    }
    setVoiceToast(null);

    const locale = getSpeechLocale(language);
    const SpeechRec =
      typeof window !== "undefined"
        ? ((window as unknown as Record<string, unknown>).SpeechRecognition ||
            (window as unknown as Record<string, unknown>)
              .webkitSpeechRecognition)
        : null;

    if (SpeechRec && typeof SpeechRec === "function") {
      try {
        const rec = new (SpeechRec as new () => {
          lang: string;
          interimResults: boolean;
          maxAlternatives: number;
          onresult: (ev: {
            results: ArrayLike<ArrayLike<{ transcript: string }>>;
          }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
          stop: () => void;
        })();
        rec.lang = locale;
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = (ev) => {
          const transcript = ev.results?.[0]?.[0]?.transcript?.trim() ?? "";
          if (transcript) {
            applyParsedVoice(transcript);
          } else {
            setVoiceToast(t.voiceUnclearRetry);
          }
        };
        rec.onerror = () => {
          setListening(false);
          setVoiceToast(t.micDeniedError);
        };
        rec.onend = () => {
          setListening(false);
          recognitionRef.current = null;
        };
        recognitionRef.current = rec;
        setListening(true);
        rec.start();
        return;
      } catch {
        // Fall through to MediaRecorder fallback below
      }
    }

    // Fallback: record audio and transcribe via /api/transcribe
    if (
      isOffline ||
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setVoiceToast(t.micUnsupportedError);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setListening(false);
        const blob = new Blob(audioChunksRef.current, {
          type: mr.mimeType || "audio/webm",
        });
        if (blob.size < 400) {
          setVoiceToast(t.micShortError);
          return;
        }
        try {
          const base64 = await blobToBase64(blob);
          const data = await callProtectedApi<{ transcript?: string }>(
            "/api/transcribe",
            {
              method: "POST",
              isAiEndpoint: true,
              body: {
                audioBase64: base64,
                mimeType: blob.type || "audio/webm",
                language,
                locale,
              },
            }
          );
          if (data.transcript) {
            applyParsedVoice(data.transcript);
          } else {
            setVoiceToast(t.voiceUnclearRetry);
          }
        } catch {
          setVoiceToast(t.serverBusyFallback);
        }
      };
      mediaRecorderRef.current = mr;
      setListening(true);
      mr.start();
    } catch {
      setVoiceToast(t.micDeniedError);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numAmount = Math.round(Number(amount));
    if (!Number.isFinite(numAmount) || numAmount <= 0) return;

    const newEntry: KharchEntry = {
      id: `kh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category,
      date: date || new Date().toISOString().slice(0, 10),
      crop: crop.trim() || regionalCrops[0]?.label || "Crop",
      season,
      amount: numAmount,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };
    onAddEntry(newEntry);
    setAmount("");
    setNote("");
  }

  const uniqueCrops = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => set.add(e.crop));
    return Array.from(set);
  }, [entries]);

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (filterCrop !== "ALL" && entry.crop !== filterCrop) return false;
      if (filterSeason !== "ALL" && entry.season !== filterSeason) return false;
      return true;
    });
  }, [entries, filterCrop, filterSeason]);

  const summary = useMemo(() => {
    let totalExpense = 0;
    let totalIncome = 0;
    for (const item of filtered) {
      if (item.category === "sale_income") {
        totalIncome += item.amount;
      } else {
        totalExpense += item.amount;
      }
    }
    const netProfit = totalIncome - totalExpense;
    const safeAcres = Math.max(0.5, acreage || 1);
    const costPerAcre = Math.round(totalExpense / safeAcres);
    return { totalExpense, totalIncome, netProfit, costPerAcre };
  }, [filtered, acreage]);

  const pieData = useMemo(() => {
    const map = new Map<KharchCategory, number>();
    for (const item of filtered) {
      if (item.category === "sale_income") continue;
      map.set(item.category, (map.get(item.category) ?? 0) + item.amount);
    }
    return Array.from(map.entries()).map(([cat, value]) => ({
      name: translateKharchCategory(cat, language),
      value,
    }));
  }, [filtered, language]);

  const monthlyData = useMemo(() => {
    const map = new Map<string, { month: string; expense: number; income: number }>();
    for (const item of filtered) {
      const key = item.date.slice(0, 7); // YYYY-MM
      const cur = map.get(key) ?? { month: key, expense: 0, income: 0 };
      if (item.category === "sale_income") {
        cur.income += item.amount;
      } else {
        cur.expense += item.amount;
      }
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.month.localeCompare(b.month)
    );
  }, [filtered]);

  const summarySpeechText = useMemo(() => {
    if (language === "hi") {
      return `आपके खाते के अनुसार कुल खर्च ${summary.totalExpense} रुपये, कुल आमदनी ${summary.totalIncome} रुपये और शुद्ध ${
        summary.netProfit >= 0 ? "मुनाफा" : "घाटा"
      } ${Math.abs(summary.netProfit)} रुपये है। प्रति एकड़ खर्च लगभग ${summary.costPerAcre} रुपये है।`;
    }
    if (language === "hinglish") {
      return `Aapke hisab ke anusaar kul kharch ${summary.totalExpense} rupaye, kul kamai ${summary.totalIncome} rupaye aur shuddh ${
        summary.netProfit >= 0 ? "munafa" : "nuksan"
      } ${Math.abs(summary.netProfit)} rupaye hai. Har acre kharch lagbhag ${summary.costPerAcre} rupaye hai.`;
    }
    return `According to your farm ledger, total expense is Rs ${summary.totalExpense}, total income is Rs ${summary.totalIncome}, and net ${
      summary.netProfit >= 0 ? "profit" : "loss"
    } is Rs ${Math.abs(summary.netProfit)}. Your cost per acre is Rs ${summary.costPerAcre}.`;
  }, [summary, language]);

  const whatsappHref = useMemo(() => {
    const lines = [
      `*${t.brandName} — ${t.kharchHeading}*`,
      `${t.kharchTotalExpense}: ₹${formatNum(summary.totalExpense, language)}`,
      `${t.kharchTotalIncome}: ₹${formatNum(summary.totalIncome, language)}`,
      `${summary.netProfit >= 0 ? t.kharchNetProfit : t.kharchNetLoss}: ₹${formatNum(
        Math.abs(summary.netProfit),
        language
      )}`,
      `${t.kharchCostPerAcre}: ₹${formatNum(summary.costPerAcre, language)}`,
      "",
      t.aiSafetyNote,
    ];
    return `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [summary, language, t]);

  function exportCsv() {
    if (filtered.length === 0) return;
    const headers = t.kharchCsvHeaders;
    const rows = filtered.map((item) =>
      [
        item.date,
        item.category === "sale_income" ? "Income" : "Expense",
        translateKharchCategory(item.category, language),
        item.crop,
        translateSeason(item.season, language),
        item.amount,
        item.note,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv =
      "\uFEFF" + [headers.map((h) => `"${h}"`).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kisanvision-kharch-munafa-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    if (filtered.length === 0) return;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const margin = 42;
    let y = 50;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.setTextColor(21, 105, 63);
    doc.text("KisanVision - Kharch-Munafa Ledger Report", margin, y);

    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(74, 90, 79);
    doc.text(
      `Generated: ${new Date().toLocaleString("en-IN")} | Entries: ${filtered.length} | Farm: ${acreage} acres`,
      margin,
      y
    );

    y += 22;
    doc.setDrawColor(212, 235, 217);
    doc.setFillColor(242, 250, 245);
    doc.roundedRect(margin, y, 510, 56, 6, 6, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(20, 31, 23);
    doc.text(
      `Total Expense: INR ${summary.totalExpense.toLocaleString("en-IN")}`,
      margin + 14,
      y + 22
    );
    doc.text(
      `Total Income: INR ${summary.totalIncome.toLocaleString("en-IN")}`,
      margin + 270,
      y + 22
    );
    doc.text(
      `Net ${summary.netProfit >= 0 ? "Profit" : "Loss"}: INR ${Math.abs(
        summary.netProfit
      ).toLocaleString("en-IN")}`,
      margin + 14,
      y + 42
    );
    doc.text(
      `Cost / Acre: INR ${summary.costPerAcre.toLocaleString("en-IN")}`,
      margin + 270,
      y + 42
    );

    y += 78;
    doc.setFontSize(9);
    doc.setTextColor(74, 90, 79);
    doc.text("Date", margin, y);
    doc.text("Category", margin + 80, y);
    doc.text("Crop / Season", margin + 190, y);
    doc.text("Note", margin + 305, y);
    doc.text("Amount (INR)", margin + 435, y);
    y += 8;
    doc.line(margin, y, margin + 510, y);
    y += 16;

    doc.setFont("helvetica", "normal");
    doc.setTextColor(20, 31, 23);
    for (const item of filtered) {
      if (y > 760) {
        doc.addPage();
        y = 50;
      }
      doc.text(item.date, margin, y);
      doc.text(
        pdfSafeAscii(item.category.replace("_", " "), "Entry").slice(0, 18),
        margin + 80,
        y
      );
      doc.text(
        `${pdfSafeAscii(item.crop, "Crop").slice(0, 12)} (${item.season})`,
        margin + 190,
        y
      );
      doc.text(pdfSafeAscii(item.note || "-", "-").slice(0, 22), margin + 305, y);
      const sign = item.category === "sale_income" ? "+" : "-";
      doc.text(
        `${sign}INR ${item.amount.toLocaleString("en-IN")}`,
        margin + 435,
        y
      );
      y += 18;
    }

    doc.save(
      `kisanvision-kharch-munafa-${new Date().toISOString().slice(0, 10)}.pdf`
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Export + Voice + WhatsApp */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141F17] [text-wrap:balance]">
            {t.kharchHeading}
          </h1>
          <p className="text-sm text-[#4A5A4F] mt-1">{t.kharchSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              void voice.speak("kharch-summary", summarySpeechText, language)
            }
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] cursor-pointer"
          >
            {voice.activeKey === "kharch-summary" ? (
              <>
                <Square className="w-4 h-4" />
                {t.stopAudioBtn}
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                {t.listenResultBtn}
              </>
            )}
          </button>

          {voice.hasLastSpoken && (
            <button
              type="button"
              onClick={voice.replay}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#BFE0CB] rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.replayAudioBtn}
            </button>
          )}

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#141F17] bg-white border border-[#CFE0D5] rounded-xl hover:bg-[#F2FAF5]"
          >
            <Share2 className="w-4 h-4 text-[#15693F]" />
            {t.whatsappShareBtn}
          </a>

          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#141F17] bg-white border border-[#CFE0D5] rounded-xl hover:bg-[#F2FAF5] disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#15693F]" />
            {t.exportCsvBtn}
          </button>

          <button
            type="button"
            onClick={exportPdf}
            disabled={filtered.length === 0}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#141F17] bg-white border border-[#CFE0D5] rounded-xl hover:bg-[#F2FAF5] disabled:opacity-50 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#15693F]" />
            {t.exportPdfBtn}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE7DF] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#5E7064]">{t.kharchTotalExpense}</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-[#B45309] mt-1">
            ₹{formatNum(summary.totalExpense, language)}
          </p>
        </div>
        <div className="bg-white border border-[#DCE7DF] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#5E7064]">{t.kharchTotalIncome}</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-[#15693F] mt-1">
            ₹{formatNum(summary.totalIncome, language)}
          </p>
        </div>
        <div className="bg-white border border-[#DCE7DF] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#5E7064]">
            {summary.netProfit >= 0 ? t.kharchNetProfit : t.kharchNetLoss}
          </p>
          <p
            className={`text-2xl font-mono font-bold tabular-nums mt-1 ${
              summary.netProfit >= 0 ? "text-[#15693F]" : "text-[#B91C1C]"
            }`}
          >
            {summary.netProfit >= 0 ? "+" : "-"}₹
            {formatNum(Math.abs(summary.netProfit), language)}
          </p>
        </div>
        <div className="bg-white border border-[#DCE7DF] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#5E7064]">
            {t.kharchCostPerAcre} ({acreage} {t.acresLabel})
          </p>
          <p className="text-2xl font-mono font-bold tabular-nums text-[#141F17] mt-1">
            ₹{formatNum(summary.costPerAcre, language)}
          </p>
        </div>
      </section>

      {/* Add Entry Form + Voice Entry */}
      <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#141F17] flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#15693F]" />
              {t.kharchAddTitle}
            </h2>
            <p className="text-xs text-[#5E7064] mt-0.5">{t.kharchVoiceHint}</p>
          </div>

          <button
            type="button"
            onClick={() => void handleToggleVoiceEntry()}
            className={`min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors shrink-0 cursor-pointer ${
              listening
                ? "bg-[#B91C1C] text-white hover:bg-[#991B1B]"
                : "bg-[#F1FAF4] text-[#15693F] border border-[#9FD0B3] hover:bg-[#E2F4E8]"
            }`}
          >
            {listening ? (
              <>
                <MicOff className="w-4 h-4 animate-pulse" />
                {t.kharchVoiceStopBtn}
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                {t.kharchVoiceBtn}
              </>
            )}
          </button>
        </div>

        {voiceToast && (
          <div className="bg-[#EAF7EF] border border-[#BFE0CB] rounded-xl px-4 py-2.5 text-xs font-semibold text-[#15693F] flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{voiceToast}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2C3B31]">
                {t.kharchCategoryLabel}
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as KharchCategory)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17]"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {translateKharchCategory(cat, language)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2C3B31]">
                {t.kharchAmountLabel}
              </span>
              <input
                type="number"
                min={1}
                required
                placeholder="2000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17]"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2C3B31]">
                {t.kharchCropLabel}
              </span>
              <input
                type="text"
                list="kharch-crop-suggestions"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17]"
              />
              <datalist id="kharch-crop-suggestions">
                {regionalCrops.map((c) => (
                  <option key={c.key} value={c.label} />
                ))}
              </datalist>
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2C3B31]">
                {t.seasonLabel}
              </span>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as FarmSeason)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17]"
              >
                <option value="Kharif">{t.seasonKharif}</option>
                <option value="Rabi">{t.seasonRabi}</option>
                <option value="Zaid">{t.seasonZaid}</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2C3B31]">
                {t.kharchDateLabel}
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17]"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2C3B31]">
                {t.kharchNoteLabel}
              </span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.kharchNotePlaceholder}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl text-[#141F17]"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#15693F] rounded-xl hover:bg-[#115533] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.kharchAddEntryBtn}
            </button>
          </div>
        </form>
      </section>

      {/* Charts: Pie by Category + Monthly Expense vs Income */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-3">
            <div>
              <h3 className="text-base font-semibold text-[#141F17]">
                {t.kharchPieTitle}
              </h3>
              <p className="text-xs text-[#5E7064]">{t.kharchPieSubtitle}</p>
            </div>
            <div className="h-64 w-full">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={82}
                      label={(entry) => entry.name}
                    >
                      {pieData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) =>
                        `₹${formatNum(Number(val ?? 0), language)}`
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#5E7064]">
                  —
                </div>
              )}
            </div>
          </section>

          <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-3">
            <div>
              <h3 className="text-base font-semibold text-[#141F17]">
                {t.kharchMonthlyTitle}
              </h3>
              <p className="text-xs text-[#5E7064]">
                {t.kharchMonthlySubtitle}
              </p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyData}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EBF2ED" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: "#4A5A4F" }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#4A5A4F" }} />
                  <Tooltip
                    formatter={(val) =>
                      `₹${formatNum(Number(val ?? 0), language)}`
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="expense"
                    name={t.kharchTotalExpense}
                    fill="#D97706"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="income"
                    name={t.kharchTotalIncome}
                    fill="#15693F"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* Ledger Table with Crop & Season Filters */}
      <section className="bg-white border border-[#DCE7DF] rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#EBF2ED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#141F17]">
            {t.kharchEntriesTitle} ({filtered.length})
          </h3>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label={t.kharchFilterCrop}
              value={filterCrop}
              onChange={(e) => setFilterCrop(e.target.value)}
              className="min-h-[38px] px-3 py-1.5 bg-[#F7FCF9] border border-[#CFE0D5] rounded-lg text-[#141F17]"
            >
              <option value="ALL">{t.kharchAllCrops}</option>
              {uniqueCrops.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label={t.kharchFilterSeason}
              value={filterSeason}
              onChange={(e) => setFilterSeason(e.target.value)}
              className="min-h-[38px] px-3 py-1.5 bg-[#F7FCF9] border border-[#CFE0D5] rounded-lg text-[#141F17]"
            >
              <option value="ALL">{t.kharchAllSeasons}</option>
              <option value="Kharif">{t.seasonKharif}</option>
              <option value="Rabi">{t.seasonRabi}</option>
              <option value="Zaid">{t.seasonZaid}</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center max-w-md mx-auto space-y-1.5">
            <Wallet className="w-9 h-9 text-[#15693F] mx-auto" />
            <p className="text-base font-semibold text-[#141F17]">
              {t.kharchEmptyTitle}
            </p>
            <p className="text-sm text-[#4A5A4F]">{t.kharchEmptyDesc}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F7FCF9] border-b border-[#EBF2ED] text-[#4A5A4F]">
                  <th className="py-3 px-4">{t.kharchDateLabel}</th>
                  <th className="py-3 px-3">{t.kharchCategoryLabel}</th>
                  <th className="py-3 px-3">{t.kharchCropLabel}</th>
                  <th className="py-3 px-3">{t.kharchNoteLabel}</th>
                  <th className="py-3 px-4 text-right">{t.kharchAmountLabel}</th>
                  <th className="py-3 px-3 text-right">{t.colRemove}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBF2ED]">
                {filtered.map((item) => {
                  const isIncome = item.category === "sale_income";
                  return (
                    <tr key={item.id} className="hover:bg-[#F9FDFA]">
                      <td className="py-3 px-4 font-mono text-xs text-[#4A5A4F] whitespace-nowrap">
                        {item.date}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-md border ${
                            isIncome
                              ? "bg-[#EAF7EF] text-[#15693F] border-[#BFE0CB]"
                              : "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]"
                          }`}
                        >
                          {translateKharchCategory(item.category, language)}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-[#141F17]">
                          {item.crop}
                        </span>
                        <span className="block text-[11px] text-[#5E7064]">
                          {translateSeason(item.season, language)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#2C3B31] max-w-[240px] truncate">
                        {item.note || "—"}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          isIncome ? "text-[#15693F]" : "text-[#B45309]"
                        }`}
                      >
                        {isIncome ? "+" : "-"}₹{formatNum(item.amount, language)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(item.id)}
                          aria-label={t.colRemove}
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

      {/* Safety Note */}
      <div className="bg-[#F7FCF9] border border-[#CFE0D5] rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-[#2C3B31]">
        <ShieldAlert className="w-4 h-4 text-[#15693F] shrink-0 mt-0.5" />
        <span>{t.aiSafetyNote}</span>
      </div>
    </div>
  );
}
