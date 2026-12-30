"use client";

import React, { useState, useRef, useEffect } from "react";
import { EXAMS_DATA } from "@/data/exams";
import { ExamLevelConfig, ExamTask, EvaluationResult, TopicOption } from "@/types/exam";
import { TestDafChart, OsdPictureScene } from "@/components/ExamVisuals";
import { ResultView } from "@/components/ResultView";
import {
  Mic,
  Square,
  Play,
  Clock,
  AlertTriangle,
  Sparkles,
  Volume2,
  RotateCcw,
  Send,
  Loader2,
  Dices,
  Users,
  BarChart3,
  Image as ImageIcon,
} from "lucide-react";

type Stage = "select" | "prep" | "speak" | "evaluating" | "result";

export default function HomePage() {
  const [selectedExam, setSelectedExam] = useState<ExamLevelConfig>(EXAMS_DATA[2]);
  const [customTasks, setCustomTasks] = useState<Record<string, ExamTask[]>>({});
  const [selectedTask, setSelectedTask] = useState<ExamTask>(EXAMS_DATA[2].tasks[0]);
  const [chosenTopic, setChosenTopic] = useState<TopicOption | null>(null);
  const [stage, setStage] = useState<Stage>("select");

  const [genMode, setGenMode] = useState<"monologue" | "dialogue" | "chart" | "picture">("monologue");
  const [topicHint, setTopicHint] = useState("");
  const [generatingTask, setGeneratingTask] = useState(false);

  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [notes, setNotes] = useState<string>("");

  const [voiceName, setVoiceName] = useState<"Kore" | "Orus">("Kore");
  const [ttsLoading, setTtsLoading] = useState(false);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [dialogueHistory, setDialogueHistory] = useState<{ role: "partner" | "candidate"; text: string }[]>([]);
  const [candidateTurnInput, setCandidateTurnInput] = useState("");
  const [partnerLoading, setPartnerLoading] = useState(false);

  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const availableTasks = [...(customTasks[selectedExam.id] || []), ...selectedExam.tasks];

  useEffect(() => {
    if ((stage === "prep" || stage === "speak") && timeLeft > 0) {
      const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [stage, timeLeft]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const stopAllSpeech = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const fallbackBrowserSpeak = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "de-DE";
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  const speakGerman = async (text: string) => {
    stopAllSpeech();
    setTtsLoading(true);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voiceName }),
      });

      if (!res.ok) throw new Error("TTS fallback");

      const wavBlob = await res.blob();
      const url = URL.createObjectURL(wavBlob);
      const audio = new Audio(url);
      activeAudioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        activeAudioRef.current = null;
      };
      await audio.play();
    } catch {
      fallbackBrowserSpeak(text);
    } finally {
      setTtsLoading(false);
    }
  };

  const handleSelectExam = (exam: ExamLevelConfig) => {
    setSelectedExam(exam);
    const list = [...(customTasks[exam.id] || []), ...exam.tasks];
    setSelectedTask(list[0]);
    setChosenTopic(list[0].topicOptions?.[0] || null);
    if (exam.provider === "TestDaF") setGenMode("chart");
    else if (exam.id === "osd_b2") setGenMode("picture");
    else setGenMode("monologue");
  };

  const handleSelectTask = (task: ExamTask) => {
    setSelectedTask(task);
    setChosenTopic(task.topicOptions?.[0] || null);
  };

  const generateNewTaskWithAi = async () => {
    setGeneratingTask(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/generate-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: selectedExam.provider,
          level: selectedExam.level,
          preferredMode: genMode,
          customTopicHint: topicHint.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.task) throw new Error(data.error || "Generatsiya xatosi");

      const newTask: ExamTask = data.task;
      setCustomTasks((prev) => ({
        ...prev,
        [selectedExam.id]: [newTask, ...(prev[selectedExam.id] || [])],
      }));
      setSelectedTask(newTask);
      setChosenTopic(newTask.topicOptions?.[0] || null);
      setTopicHint("");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Yangi variant yaratib bo'lmadi");
    } finally {
      setGeneratingTask(false);
    }
  };

  const startPreparation = () => {
    stopAllSpeech();
    setErrorMsg(null);
    setAudioBlob(null);
    setAudioUrl(null);
    setNotes("");
    setDialogueHistory([]);
    if (selectedTask.topicOptions && !chosenTopic) {
      setChosenTopic(selectedTask.topicOptions[0]);
    }
    setTimeLeft(selectedTask.prepTimeSec);
    setStage("prep");
  };

  const startSpeakingStage = async () => {
    stopAllSpeech();
    setTimeLeft(selectedTask.speakTimeSec);
    setStage("speak");
    if (selectedTask.mode === "dialogue" && selectedTask.partnerOpeningDe) {
      setDialogueHistory([{ role: "partner", text: selectedTask.partnerOpeningDe }]);
      speakGerman(selectedTask.partnerOpeningDe);
    }
    await startRecording();
  };

  const startRecording = async () => {
    try {
      setErrorMsg(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const options: MediaRecorderOptions = { audioBitsPerSecond: 32000 };
      const recorder = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? new MediaRecorder(stream, { ...options, mimeType: "audio/webm;codecs=opus" })
        : new MediaRecorder(stream, options);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      setErrorMsg("Mikrofonga ruxsat berilmadi. Brauzer sozlamalaridan mikrofonni yoqing.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const sendDialogueTurn = async () => {
    if (!candidateTurnInput.trim()) return;
    const msg = candidateTurnInput.trim();
    const updatedHistory = [...dialogueHistory, { role: "candidate" as const, text: msg }];
    setDialogueHistory(updatedHistory);
    setCandidateTurnInput("");
    setPartnerLoading(true);

    try {
      const res = await fetch("/api/partner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: selectedExam.provider,
          level: selectedExam.level,
          taskInstruction: selectedTask.instructionDe,
          partnerCard: selectedTask.partnerCard,
          history: updatedHistory,
          userMessage: msg,
        }),
      });
      const data = await res.json();
      if (data.reply) {
        setDialogueHistory([...updatedHistory, { role: "partner", text: data.reply }]);
        speakGerman(data.reply);
      }
    } catch {
      setErrorMsg("AI suhbatdosh bilan aloqada xatolik.");
    } finally {
      setPartnerLoading(false);
    }
  };

  const submitForEvaluation = async () => {
    stopAllSpeech();
    stopRecording();
    setStage("evaluating");
    setErrorMsg(null);

    setTimeout(async () => {
      try {
        const finalBlob =
          chunksRef.current.length > 0
            ? new Blob(chunksRef.current, { type: "audio/webm" })
            : audioBlob;

        if (!finalBlob && dialogueHistory.length <= 1) {
          setErrorMsg("Ovozli javob yozib olinmadi. Iltimos, qayta urinib ko'ring.");
          setStage("speak");
          return;
        }

        const formData = new FormData();
        if (finalBlob) {
          formData.append("audio", finalBlob, "response.webm");
        }
        formData.append("examConfig", JSON.stringify(selectedExam));
        formData.append("task", JSON.stringify(selectedTask));
        formData.append("dialogueHistory", JSON.stringify(dialogueHistory));
        if (chosenTopic) {
          formData.append("chosenTopic", JSON.stringify(chosenTopic));
        }

        const res = await fetch("/api/evaluate", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Baholash xatosi");

        setResult(data);
        setStage("result");
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : "Server xatoligi");
        setStage("speak");
      }
    }, 500);
  };

  const activeInstructionDe = chosenTopic ? chosenTopic.instructionDe : selectedTask.instructionDe;
  const activeInstructionUz = chosenTopic ? chosenTopic.instructionUz : selectedTask.instructionUz;
  const activeBullets = chosenTopic ? chosenTopic.bulletPoints : selectedTask.bulletPoints;

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <header className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-5 print:hidden">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
            🇩🇪 Deutsch Oral AI-Trenajyor
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Goethe-Zertifikat, telc, TestDaF va ÖSD og‘zaki imtihonlariga rasmiy mezonlar asosida tayyorlov
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white border rounded-lg px-3 py-1.5 text-xs">
            <Volume2 className="w-4 h-4 text-blue-600" />
            <span className="text-slate-500">Ovoz:</span>
            <select
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value as "Kore" | "Orus")}
              className="font-semibold text-slate-800 bg-transparent outline-none cursor-pointer"
            >
              <option value="Kore">Ayol (Tabiiy)</option>
              <option value="Orus">Erkak (Tabiiy)</option>
            </select>
          </div>

          {stage !== "select" && (
            <button
              onClick={() => {
                stopAllSpeech();
                stopRecording();
                setStage("select");
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border rounded-lg hover:bg-slate-50"
            >
              <RotateCcw className="w-4 h-4" /> Imtihonni o‘zgartirish
            </button>
          )}
        </div>
      </header>

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-3 print:hidden">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span className="text-sm">{errorMsg}</span>
        </div>
      )}

      {stage === "select" && (
        <div className="space-y-8">
          <section>
            <h2 className="text-lg font-semibold mb-3">1. Imtihon va darajani tanlang</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {EXAMS_DATA.map((exam) => {
                const active = exam.id === selectedExam.id;
                return (
                  <button
                    key={exam.id}
                    onClick={() => handleSelectExam(exam)}
                    className={`text-left p-4 rounded-xl border transition ${
                      active
                        ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                      {exam.provider}
                    </span>
                    <div className="font-bold text-slate-900 mt-1">{exam.level}</div>
                    <div className="text-xs text-slate-500 mt-1">{exam.scaleLabel}</div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white border rounded-2xl p-6 shadow-sm space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xl font-bold text-slate-900">
                  {selectedExam.provider} — {selectedExam.level}
                </h3>
                <span className="text-xs font-medium px-3 py-1 bg-slate-100 rounded-full text-slate-700">
                  O‘tish bali: {selectedExam.passingScore} / {selectedExam.maxScore}
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
                <strong>Muhim:</strong> {selectedExam.officialNotesUz}
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-800 mb-2">Rasmiy baholash mezonlari:</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedExam.criteria.map((c) => (
                  <div key={c.id} className="text-xs p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="font-semibold text-slate-800">{c.name}</span> ({c.maxPoints} ball):{" "}
                    <span className="text-slate-600">{c.description}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-indigo-950 flex items-center gap-2">
                  <Dices className="w-4 h-4 text-indigo-600" /> Har safar yangi variant yaratish (AI Generator)
                </div>
                <span className="text-[11px] font-medium text-indigo-700 bg-white px-2.5 py-0.5 rounded-full border border-indigo-200">
                  Cheksiz variantlar
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={genMode}
                  onChange={(e) => setGenMode(e.target.value as typeof genMode)}
                  className="px-3 py-2 text-xs font-medium bg-white border rounded-lg text-slate-800"
                >
                  <option value="monologue">Monolog / Taqdimot (Vortrag)</option>
                  <option value="dialogue">Dialog / Juftlik bahsi (Partner)</option>
                  {selectedExam.provider === "TestDaF" && (
                    <option value="chart">TestDaF Grafik / Diagramma tahlili</option>
                  )}
                  {selectedExam.id === "osd_b2" && (
                    <option value="picture">ÖSD B2 Rasmli tasvir (Bildbeschreibung)</option>
                  )}
                </select>
                <input
                  type="text"
                  value={topicHint}
                  onChange={(e) => setTopicHint(e.target.value)}
                  placeholder="Ixtiyoriy mavzu (masalan: KI, Medizin, Umwelt)..."
                  className="flex-1 px-3 py-2 text-xs bg-white border rounded-lg outline-none"
                />
                <button
                  onClick={generateNewTaskWithAi}
                  disabled={generatingTask}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
                >
                  {generatingTask ? <Loader2 className="w-4 h-4 animate-spin" /> : <Dices className="w-4 h-4" />}
                  Yangi variant yaratish
                </button>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-800 mb-2">2. Topshiriqni tanlang:</h4>
              <div className="space-y-2">
                {availableTasks.map((task) => (
                  <label
                    key={task.id}
                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition ${
                      selectedTask.id === task.id
                        ? "border-blue-600 bg-blue-50/40"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="task"
                      checked={selectedTask.id === task.id}
                      onChange={() => handleSelectTask(task)}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-2 py-0.5 bg-slate-200 rounded">
                          {task.partLabel}
                        </span>
                        <span className="font-semibold text-slate-900">{task.title}</span>
                        {task.isAiGenerated && (
                          <span className="text-[11px] px-2 py-0.5 bg-indigo-100 text-indigo-800 font-semibold rounded-full">
                            ✨ AI Yangi Variant
                          </span>
                        )}
                        {task.chartData && (
                          <span className="text-[11px] px-2 py-0.5 bg-emerald-100 text-emerald-800 font-semibold rounded-full inline-flex items-center gap-1">
                            <BarChart3 className="w-3 h-3" /> Grafik
                          </span>
                        )}
                        {task.visualScene && (
                          <span className="text-[11px] px-2 py-0.5 bg-purple-100 text-purple-800 font-semibold rounded-full inline-flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" /> Rasm
                          </span>
                        )}
                        <span className="text-xs text-blue-600 font-medium">
                          ({task.mode === "dialogue" ? "AI Suhbatdosh bilan dialog" : "Monolog / Taqdimot"})
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{task.instructionUz}</p>
                      <div className="text-xs text-slate-500 mt-2 flex gap-4">
                        <span>⏱ Tayyorgarlik: {formatTime(task.prepTimeSec)}</span>
                        <span>🎙 Gapirish vaqti: {formatTime(task.speakTimeSec)}</span>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <button
              onClick={startPreparation}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition"
            >
              <Play className="w-5 h-5" /> Imtihon simulyatsiyasini boshlash
            </button>
          </section>
        </div>
      )}

      {stage === "prep" && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <span className="text-xs font-bold text-blue-600 uppercase">
                Tayyorgarlik bosqichi (Vorbereitungszeit)
              </span>
              <h2 className="text-xl font-bold text-slate-900">{selectedTask.title}</h2>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-900 rounded-xl font-mono font-bold text-lg">
              <Clock className="w-5 h-5" /> {formatTime(timeLeft)}
            </div>
          </div>

          {selectedTask.topicOptions && selectedTask.topicOptions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-800">
                Rasmiy qoida: Quyidagi 2 ta mavzudan BIRINI tanlang:
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedTask.topicOptions.map((opt) => {
                  const active = chosenTopic?.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setChosenTopic(opt)}
                      className={`text-left p-4 rounded-xl border transition ${
                        active
                          ? "border-blue-600 bg-blue-50 ring-2 ring-blue-600/20"
                          : "border-slate-200 bg-slate-50 hover:border-slate-300"
                      }`}
                    >
                      <div className="font-bold text-sm text-slate-900">{opt.titleDe}</div>
                      <p className="text-xs text-slate-600 mt-1">{opt.instructionUz}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedTask.chartData && <TestDafChart chart={selectedTask.chartData} />}
          {selectedTask.visualScene && <OsdPictureScene scene={selectedTask.visualScene} />}

          {selectedTask.partnerCard && (
            <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-1.5 text-xs">
              <div className="font-bold text-indigo-950 flex items-center gap-1.5 text-sm">
                <Users className="w-4 h-4 text-indigo-600" /> Juftlik / Partner kartochkasi (Rollenkarte)
              </div>
              <div>
                <strong>AI Hamkor roli:</strong> {selectedTask.partnerCard.partnerRoleDe}
              </div>
              <div>
                <strong>Hamkor pozitsiyasi:</strong> {selectedTask.partnerCard.partnerStanceDe}
              </div>
              <div>
                <strong>Sizning vazifangiz:</strong> {selectedTask.partnerCard.candidateRoleDe}
              </div>
            </div>
          )}

          <div className="p-4 bg-slate-50 rounded-xl border space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="font-medium text-slate-900 flex-1">{activeInstructionDe}</p>
              <button
                onClick={() => speakGerman(activeInstructionDe)}
                disabled={ttsLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-lg shrink-0 transition"
              >
                {ttsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
                Topshiriqni tinglash
              </button>
            </div>
            <p className="text-sm text-slate-600 italic">{activeInstructionUz}</p>
            <ul className="list-disc list-inside text-sm text-slate-700 space-y-1 pt-2">
              {activeBullets.map((bp, idx) => (
                <li key={idx}>{bp}</li>
              ))}
            </ul>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Qoralama / Stichpunkte (to‘liq gap emas, faqat kalit so‘zlar yozing):
            </label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Masalan: Einleitung -> Grafik/Bild -> Pro & Kontra -> Fazit..."
              className="w-full p-3 border rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <button
            onClick={startSpeakingStage}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2"
          >
            <Mic className="w-5 h-5" /> Tayyorman — Javob berishni boshlash
          </button>
        </div>
      )}

      {stage === "speak" && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div className="flex items-center gap-3">
              <span
                className={`w-3.5 h-3.5 rounded-full ${
                  isRecording ? "bg-red-600 animate-pulse" : "bg-slate-400"
                }`}
              />
              <div>
                <span className="text-xs font-bold text-red-600 uppercase">
                  {isRecording ? "Ovoz yozilmoqda..." : "Yozish to'xtatilgan"}
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  {chosenTopic ? chosenTopic.titleDe : selectedTask.title}
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 rounded-xl font-mono font-bold text-lg">
              <Clock className="w-5 h-5" /> {formatTime(timeLeft)}
            </div>
          </div>

          {selectedTask.chartData && <TestDafChart chart={selectedTask.chartData} />}
          {selectedTask.visualScene && <OsdPictureScene scene={selectedTask.visualScene} />}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border text-sm space-y-2">
              <div className="font-semibold text-slate-800">Topshiriq punktlari:</div>
              <ul className="list-disc list-inside text-slate-700 space-y-1">
                {activeBullets.map((bp, i) => (
                  <li key={i}>{bp}</li>
                ))}
              </ul>
            </div>
            <div className="p-4 bg-amber-50/50 rounded-xl border text-sm">
              <div className="font-semibold text-slate-800 mb-1">Sizning qoralamangiz:</div>
              <p className="text-slate-700 whitespace-pre-wrap">{notes || "(Qoralama yozilmadi)"}</p>
            </div>
          </div>

          {selectedTask.mode === "dialogue" && (
            <div className="border rounded-xl p-4 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-blue-600" /> AI Imtihonchi bilan dialog
                </div>
                {ttsLoading && (
                  <span className="text-xs text-blue-600 flex items-center gap-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Tabiiy ovoz tayyorlanmoqda...
                  </span>
                )}
              </div>
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {dialogueHistory.map((m, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg text-sm ${
                      m.role === "partner"
                        ? "bg-white border text-slate-800 mr-8"
                        : "bg-blue-600 text-white ml-8"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-bold uppercase opacity-70">
                        {m.role === "partner" ? "Prüfer / Partner" : "Siz"}
                      </span>
                      {m.role === "partner" && (
                        <button
                          onClick={() => speakGerman(m.text)}
                          className="text-xs text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Tinglash
                        </button>
                      )}
                    </div>
                    {m.text}
                  </div>
                ))}
                {partnerLoading && <div className="text-xs text-slate-500">AI javob tayyorlamoqda...</div>}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={candidateTurnInput}
                  onChange={(e) => setCandidateTurnInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendDialogueTurn()}
                  placeholder="AI hamkorning navbatdagi javobini olish uchun fikringizni qisqacha yozing..."
                  className="flex-1 px-3 py-2 text-sm border rounded-lg bg-white"
                />
                <button
                  onClick={sendDialogueTurn}
                  disabled={partnerLoading}
                  className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium flex items-center gap-1"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {audioUrl && !isRecording && (
            <div className="p-3 bg-slate-100 rounded-xl flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">Yozilgan javob:</span>
              <audio controls src={audioUrl} className="h-9" />
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {isRecording ? (
              <button
                onClick={stopRecording}
                className="px-5 py-3 bg-slate-200 hover:bg-slate-300 text-slate-800 font-medium rounded-xl flex items-center gap-2"
              >
                <Square className="w-4 h-4" /> Pauza / Yozishni to‘xtatish
              </button>
            ) : (
              <button
                onClick={startRecording}
                className="px-5 py-3 bg-blue-100 hover:bg-blue-200 text-blue-800 font-medium rounded-xl flex items-center gap-2"
              >
                <Mic className="w-4 h-4" /> Qayta yozish
              </button>
            )}

            <button
              onClick={submitForEvaluation}
              className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5" /> Javobni yakunlash va AI bilan baholash
            </button>
          </div>
        </div>
      )}

      {stage === "evaluating" && (
        <div className="bg-white border rounded-2xl p-12 text-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">
            AI Imtihonchi javobingizni tekshirmoqda...
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Gemini audio yozuvni eshitib, {selectedExam.provider} ({selectedExam.level}) rasmiy mezonlari bo‘yicha ball va tavsiyalar tayyorlamoqda.
          </p>
        </div>
      )}

      {stage === "result" && result && (
        <ResultView
          result={result}
          selectedExam={selectedExam}
          taskTitle={chosenTopic ? chosenTopic.titleDe : selectedTask.title}
          onRestart={() => setStage("select")}
        />
      )}
    </main>
  );
}