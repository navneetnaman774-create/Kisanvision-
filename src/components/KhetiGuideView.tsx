import React, { useEffect, useState } from "react";
import {
  Calendar,
  ExternalLink,
  Landmark,
  Leaf,
  Loader2,
  Square,
  Volume2,
} from "lucide-react";
import type { SupportedLanguage } from "../types/kisan";
import {
  LOCALIZED_CROP_CALENDAR,
  LOCALIZED_JEEVAMRIT,
  LOCALIZED_YOJANA,
  TRANSLATIONS,
  getSpeechLocale,
} from "../i18n/translations";
import { useVoicePlayback } from "../lib/media";

interface KhetiGuideViewProps {
  language: SupportedLanguage;
  isOffline: boolean;
}

type GuideSubTab = "calendar" | "yojana" | "organic";

export function KhetiGuideView({ language, isOffline }: KhetiGuideViewProps) {
  const t = TRANSLATIONS[language];
  const voice = useVoicePlayback();

  const [subTab, setSubTab] = useState<GuideSubTab>("calendar");
  const [calendarCrop, setCalendarCrop] = useState<"paddy" | "wheat">("paddy");

  useEffect(() => {
    voice.stop();
  }, [language]);

  const stages = LOCALIZED_CROP_CALENDAR[language][calendarCrop];
  const schemes = LOCALIZED_YOJANA[language];
  const jeevamrit = LOCALIZED_JEEVAMRIT[language];

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141F17] [text-wrap:balance]">
          {t.guideHeading}
        </h1>
        <p className="text-sm text-[#4A5A4F] mt-1">{t.guideSubtitle}</p>
      </div>

      {/* Large Farmer-Friendly Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white border border-[#DCE7DF] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setSubTab("calendar")}
          className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === "calendar"
              ? "bg-[#15693F] text-white"
              : "text-[#3F5346] hover:bg-[#F2FAF5]"
          }`}
        >
          <Calendar className="w-4 h-4" />
          {t.tabCalendar}
        </button>
        <button
          type="button"
          onClick={() => setSubTab("yojana")}
          className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === "yojana"
              ? "bg-[#15693F] text-white"
              : "text-[#3F5346] hover:bg-[#F2FAF5]"
          }`}
        >
          <Landmark className="w-4 h-4" />
          {t.tabYojana}
        </button>
        <button
          type="button"
          onClick={() => setSubTab("organic")}
          className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === "organic"
              ? "bg-[#15693F] text-white"
              : "text-[#3F5346] hover:bg-[#F2FAF5]"
          }`}
        >
          <Leaf className="w-4 h-4" />
          {t.tabOrganic}
        </button>
      </div>

      {voice.error && (
        <p className="text-xs text-[#B91C1C]">{voice.error}</p>
      )}

      {/* Crop Calendar: Sowing-to-Harvest Timeline for Paddy and Wheat */}
      {subTab === "calendar" && (
        <section className="bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EBF2ED]">
            <div>
              <h2 className="text-lg font-semibold text-[#141F17]">
                {t.calendarTitle}
              </h2>
              <p className="text-xs text-[#4A5A4F]">{t.calendarSubtitle}</p>
            </div>
            <div className="flex items-center gap-1.5 p-1 bg-[#F2FAF5] rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setCalendarCrop("paddy")}
                className={`min-h-[40px] px-4 py-1.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  calendarCrop === "paddy"
                    ? "bg-[#15693F] text-white"
                    : "text-[#3F5346] hover:text-[#141F17]"
                }`}
              >
                {t.paddyToggle}
              </button>
              <button
                type="button"
                onClick={() => setCalendarCrop("wheat")}
                className={`min-h-[40px] px-4 py-1.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  calendarCrop === "wheat"
                    ? "bg-[#15693F] text-white"
                    : "text-[#3F5346] hover:text-[#141F17]"
                }`}
              >
                {t.wheatToggle}
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#EBF2ED]">
            {stages.map((st, idx) => (
              <div
                key={idx}
                className="py-4 first:pt-0 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
              >
                <div className="md:col-span-4">
                  <p className="text-sm font-semibold text-[#141F17]">
                    {st.stage}
                  </p>
                  <p className="text-xs font-mono font-medium text-[#15693F] mt-0.5">
                    {st.window}
                  </p>
                </div>
                <div className="md:col-span-5 space-y-1">
                  <p className="text-sm text-[#2C3B31] leading-relaxed">
                    {st.tasks}
                  </p>
                  <p className="text-xs text-[#15693F] font-medium">
                    {t.organicInputPrefix}: {st.organicInput}
                  </p>
                </div>
                <div className="md:col-span-3 md:text-right">
                  <p className="text-xs text-[#5E7064]">{t.waterNeedLabel}</p>
                  <p className="text-xs font-semibold text-[#141F17] mt-0.5">
                    {st.waterNeed}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sarkari Yojana Cards */}
      {subTab === "yojana" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {schemes.map((scheme) => {
            const voiceKey = `yojana-${scheme.id}`;
            return (
              <article
                key={scheme.id}
                className="bg-white border border-[#DCE7DF] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <h2 className="text-base font-semibold text-[#141F17]">
                    {scheme.name}
                  </h2>
                  <p className="text-sm font-semibold text-[#15693F]">
                    {scheme.benefit}
                  </p>
                  <div className="text-xs text-[#4A5A4F] space-y-1 pt-2 border-t border-[#EBF2ED]">
                    <p>
                      <span className="font-semibold text-[#141F17]">
                        {t.whoCanApplyLabel}:
                      </span>{" "}
                      {scheme.whoCanApply}
                    </p>
                    <p>
                      <span className="font-semibold text-[#141F17]">
                        {t.documentsLabel}:
                      </span>{" "}
                      {scheme.documents}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EBF2ED]">
                  <button
                    type="button"
                    onClick={() =>
                      voice.speak(
                        voiceKey,
                        scheme.voiceNote,
                        language,
                        getSpeechLocale(language)
                      )
                    }
                    disabled={isOffline || voice.loadingKey === voiceKey}
                    className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#15693F] bg-[#F1FAF4] border border-[#C6DFD1] rounded-lg hover:bg-[#E4F4EA] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {voice.loadingKey === voiceKey ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : voice.activeKey === voiceKey ? (
                      <Square className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                    {voice.activeKey === voiceKey
                      ? t.stopAudioBtn
                      : t.listenSchemeBtn}
                  </button>

                  <a
                    href={`https://${scheme.portal}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141F17] hover:text-[#15693F] transition-colors"
                  >
                    {scheme.portal}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Organic Soil Health Tips & Step-by-Step Jeevamrit Recipe */}
      {subTab === "organic" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Jeevamrit Recipe Card */}
          <section className="lg:col-span-7 bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#EBF2ED]">
              <div>
                <h2 className="text-lg font-semibold text-[#141F17]">
                  {t.jeevamritTitle}
                </h2>
                <p className="text-xs text-[#15693F] font-medium mt-0.5">
                  {t.jeevamritSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  voice.speak(
                    "jeevamrit-recipe",
                    jeevamrit.voiceSummary,
                    language,
                    getSpeechLocale(language)
                  )
                }
                disabled={isOffline || voice.loadingKey === "jeevamrit-recipe"}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#15693F] rounded-lg hover:bg-[#115533] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {voice.loadingKey === "jeevamrit-recipe" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : voice.activeKey === "jeevamrit-recipe" ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
                {voice.activeKey === "jeevamrit-recipe"
                  ? t.stopAudioBtn
                  : t.listenRecipeBtn}
              </button>
            </div>

            {/* Ingredients Grid */}
            <div>
              <h3 className="text-sm font-semibold text-[#141F17] mb-2.5">
                {t.ingredientsTitle}
              </h3>
              <div className="divide-y divide-[#EBF2ED] bg-[#F7FCF9] border border-[#DCE7DF] rounded-xl px-4">
                {jeevamrit.ingredients.map((ing, i) => (
                  <div
                    key={i}
                    className="py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-[#141F17]">{ing.item}</span>
                    <span className="font-mono font-semibold text-[#15693F] tabular-nums whitespace-nowrap">
                      {ing.qty}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Preparation Steps */}
            <div>
              <h3 className="text-sm font-semibold text-[#141F17] mb-2.5">
                {t.preparationTitle}
              </h3>
              <ol className="space-y-2.5 text-sm text-[#2C3B31]">
                {jeevamrit.steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#15693F] mt-0.5 tabular-nums">
                      0{i + 1}.
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Soil Health Tips */}
          <section className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#141F17]">
              {t.soilHealthTitle}
            </h2>
            <div className="divide-y divide-[#EBF2ED]">
              {jeevamrit.soilTips.map((tip, i) => (
                <div key={i} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <p className="text-sm font-semibold text-[#141F17]">
                    {tip.title}
                  </p>
                  <p className="text-sm text-[#4A5A4F] leading-relaxed">
                    {tip.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
