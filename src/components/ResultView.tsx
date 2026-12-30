"use client";

import React from "react";
import { ExamLevelConfig, EvaluationResult } from "@/types/exam";
import { Award, FileDown, BookOpen, CheckCircle2, AlertTriangle } from "lucide-react";

interface ResultViewProps {
  result: EvaluationResult;
  selectedExam: ExamLevelConfig;
  taskTitle: string;
  onRestart: () => void;
}

export function ResultView({ result, selectedExam, taskTitle, onRestart }: ResultViewProps) {
  return (
    <div className="space-y-6">
      <div className="hidden print:block border-b-2 border-slate-800 pb-4 mb-4">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              DEUTSCH ORAL AI-TRENAJYOR — RASMIY HISOBOT
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Imtihon: {selectedExam.provider} ({selectedExam.level}) | Topshiriq: {taskTitle}
            </p>
          </div>
          <div className="text-right text-xs text-slate-500">
            <div>Sana: {new Date().toLocaleDateString("uz-UZ")}</div>
            <div>Daraja: {result.estimated_level}</div>
          </div>
        </div>
      </div>

      <div
        className={`p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          result.passed ? "bg-emerald-50 border-emerald-200" : "bg-rose-50 border-rose-200"
        }`}
      >
        <div>
          <div className="flex items-center gap-2">
            <Award className={`w-6 h-6 ${result.passed ? "text-emerald-600" : "text-rose-600"}`} />
            <span className="text-sm font-bold uppercase tracking-wide">
              {result.passed ? "Imtihondan muvaffaqiyatli o‘tdingiz!" : "Qo‘shimcha tayyorgarlik zarur"}
            </span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1">
            {result.total_score} / {result.max_score} ball
          </h2>
          <p className="text-sm text-slate-700 mt-1">
            Taxminiy baholangan daraja: <strong>{result.estimated_level}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            onClick={() => window.print()}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold text-sm inline-flex items-center gap-2 shadow-sm"
          >
            <FileDown className="w-4 h-4" /> Hisobotni PDF qilib saqlash
          </button>
          <button
            onClick={onRestart}
            className="px-5 py-2.5 bg-white border rounded-xl font-semibold text-sm hover:bg-slate-50 shadow-sm"
          >
            Yana mashq qilish
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-500 -mt-3 print:hidden">
        💡 PDF yuklab olish uchun tugmani bosing va ochilgan oynada Printer o‘rniga{" "}
        <strong>"Save as PDF / Сохранить как PDF"</strong> ni tanlang.
      </p>

      <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
        <h3 className="text-lg font-bold text-slate-900">Rasmiy mezonlar bo‘yicha tahlil</h3>
        <div className="space-y-3">
          {result.criteria_breakdown.map((c, idx) => {
            const pct = c.max_score > 0 ? Math.round((c.score / c.max_score) * 100) : 0;
            return (
              <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex justify-between text-sm font-semibold mb-1">
                  <span>
                    {c.criterion} <span className="text-xs text-slate-500">({c.grade_band})</span>
                  </span>
                  <span>
                    {c.score} / {c.max_score}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-2">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-slate-600">{c.comment_uz}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-2">
          <h3 className="text-base font-bold text-slate-900">Talaffuz va nutq ravonligi</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{result.pronunciation_and_fluency_uz}</p>
        </div>
        <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-2">
          <h3 className="text-base font-bold text-slate-900">Sizning nutqingiz (Transkript)</h3>
          <p className="text-sm text-slate-600 italic leading-relaxed">{result.transcript}</p>
        </div>
      </div>

      {result.error_corrections?.length > 0 && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Xatolar tahlili va yuqori darajali variantlar</h3>
          <div className="space-y-3">
            {result.error_corrections.map((err, idx) => (
              <div key={idx} className="p-4 rounded-xl border bg-slate-50 space-y-1.5 text-sm">
                <div className="text-rose-700">
                  <strong>Siz aytdingiz:</strong> <span className="line-through">{err.spoken}</span>
                </div>
                <div className="text-emerald-700">
                  <strong>To‘g‘ri variant:</strong> {err.corrected}
                </div>
                <div className="text-blue-700">
                  <strong>Imtihon darajasida (tavsiya):</strong> {err.upgraded_version}
                </div>
                <p className="text-xs text-slate-600 pt-1">{err.explanation_uz}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-5">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-amber-400" />
          Yakuniy tavsiyalar: Nimalarga e’tibor berishingiz kerak?
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-800/80 p-4 rounded-xl space-y-2">
            <h4 className="font-semibold text-emerald-400 text-sm flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Kuchli tomonlaringiz
            </h4>
            <ul className="list-disc list-inside text-sm text-slate-200 space-y-1">
              {result.recommendations_uz.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-xl space-y-2">
            <h4 className="font-semibold text-amber-400 text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> Alohida e’tibor bering!
            </h4>
            <ul className="list-disc list-inside text-sm text-slate-200 space-y-1">
              {result.recommendations_uz.critical_focus_areas.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
        </div>

        {result.recommendations_uz.recommended_redemittel?.length > 0 && (
          <div className="bg-slate-800/80 p-4 rounded-xl space-y-2">
            <h4 className="font-semibold text-blue-300 text-sm">
              Keyingi safar ishlatish uchun tayyor iboralar (Redemittel):
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {result.recommendations_uz.recommended_redemittel.map((r, i) => (
                <div key={i} className="p-2.5 bg-slate-900/70 rounded-lg text-xs">
                  <div className="font-bold text-white">"{r.phrase}"</div>
                  <div className="text-slate-400 mt-0.5">{r.usage_uz}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-slate-800/80 p-4 rounded-xl space-y-2">
          <h4 className="font-semibold text-white text-sm">Keyingi mashg‘ulotlar rejasi:</h4>
          <ol className="list-decimal list-inside text-sm text-slate-200 space-y-1">
            {result.recommendations_uz.next_step_plan.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}