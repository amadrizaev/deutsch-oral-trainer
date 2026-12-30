import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY sozlanmagan" }, { status: 500 });
    }

    const { provider, level, preferredMode, customTopicHint } = await req.json();

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

    const isGoetheDualTopic =
      provider === "Goethe-Zertifikat" &&
      (level.includes("B2") || level.includes("C1")) &&
      preferredMode === "monologue";

    const isTestDafChart = provider === "TestDaF" && preferredMode === "chart";
    const isOsdPic = provider === "ÖSD" && level.includes("B2") && preferredMode === "picture";

    const systemPrompt = `Du bist ein offizieller Prüfungsautor für DaF-Prüfungen (Goethe-Zertifikat, telc, TestDaF, ÖSD).
Erstelle eine brandneue, realistische, abwechslungsreiche mündliche Prüfungsaufgabe exakt im Stil von "${provider}" auf dem Niveau "${level}".
Antworte AUSSCHLIESSLICH mit validem JSON (ohne Markdown-Codeblöcke).`;

    const prompt = `Erstelle eine NEUE Prüfungsaufgabe für:
- Prüfung: ${provider}
- Niveau: ${level}
- Gewünschter Typ: ${
      isGoetheDualTopic
        ? "Goethe B2/C1 Teil 1 Kurzer Vortrag mit 2 Themen zur Auswahl (topicOptions)"
        : isTestDafChart
        ? "TestDaF Aufgabe 3 oder 6 mit statistischem Diagramm (chartData: bar oder line)"
        : isOsdPic
        ? "ÖSD B2 Aufgabe 2 Bildbeschreibung (visualScene aus den vorgegebenen sceneIds)"
        : preferredMode === "dialogue"
        ? "Dialog / Diskussion / Gemeinsam planen mit Partner-Rollenkarte (partnerCard + partnerOpeningDe)"
        : "Monolog / Präsentation / TestDaF Stellungnahme"
    }
${customTopicHint ? `- Themenwunsch des Lernenden: "${customTopicHint}"` : "- Wähle ein frisches, aktuelles Alltag-, Berufs- oder Akademiethema."}

Gib exakt dieses JSON-Schema zurück:
{
  "id": "ai_${Date.now()}",
  "partLabel": "z.B. Teil 1 / Aufgabe 3 (AI-Variante)",
  "title": "Kurzer Titel auf Deutsch",
  "mode": "${preferredMode === "dialogue" ? "dialogue" : "monologue"}",
  "prepTimeSec": ${level.includes("C1") ? 300 : provider === "TestDaF" ? 120 : 180},
  "speakTimeSec": ${provider === "TestDaF" ? 120 : 240},
  "instructionDe": "Klare Aufgabenstellung auf Deutsch",
  "instructionUz": "Aniq va qisqa topshiriq tarjimasi O'ZBEK tilida",
  "bulletPoints": ["Punkt 1", "Punkt 2", "Punkt 3", "Punkt 4"]${
    preferredMode === "dialogue"
      ? `,
  "partnerOpeningDe": "Natürlicher erster Satz des Prüfers/Partners auf Deutsch",
  "partnerCard": {
    "partnerRoleDe": "Rolle des AI-Partners",
    "partnerStanceDe": "Position und Einwände des Partners",
    "candidateRoleDe": "Aufgabe des Kandidaten"
  }`
      : ""
  }${
    isGoetheDualTopic
      ? `,
  "topicOptions": [
    {
      "id": "opt_1",
      "titleDe": "Thema 1: ...",
      "instructionDe": "Aufgabenstellung Thema 1...",
      "instructionUz": "1-mavzu tarjimasi o'zbek tilida",
      "bulletPoints": ["Punkt 1", "Punkt 2", "Punkt 3", "Punkt 4"]
    },
    {
      "id": "opt_2",
      "titleDe": "Thema 2: ...",
      "instructionDe": "Aufgabenstellung Thema 2 (anderes Themenfeld!)...",
      "instructionUz": "2-mavzu tarjimasi o'zbek tilida",
      "bulletPoints": ["Punkt 1", "Punkt 2", "Punkt 3", "Punkt 4"]
    }
  ]`
      : ""
  }${
    isTestDafChart
      ? `,
  "chartData": {
    "type": "bar",
    "titleDe": "Realistischer Grafiktitel auf Deutsch",
    "subtitleDe": "Untertitel",
    "unit": "%",
    "sourceDe": "Quelle: Beispielstatistik",
    "labels": ["Kat1", "Kat2", "Kat3", "Kat4"],
    "series": [
      { "name": "Jahr 2018", "values": [45, 62, 30, 18], "color": "#94a3b8" },
      { "name": "Jahr 2025", "values": [38, 79, 44, 27], "color": "#2563eb" }
    ]
  }`
      : ""
  }${
    isOsdPic
      ? `,
  "visualScene": {
    "sceneId": "Wähle GENAU eine ID aus: homeoffice_family | city_traffic_bikes | multigeneration_house | university_digital | consumer_packaging",
    "titleDe": "Bildtitel",
    "captionDe": "Kurze Bildunterschrift",
    "elementsSummaryForAi": "Detaillierte Beschreibung der Bildelemente für die spätere Bewertung"
  }`
      : ""
  }
}`;

    const response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
    });

    const task = JSON.parse(response.text || "{}");
    task.isAiGenerated = true;
    return NextResponse.json({ task });
  } catch (err) {
    console.error("Generate task error:", err);
    return NextResponse.json({ error: "Yangi topshiriq yaratishda xatolik yuz berdi" }, { status: 500 });
  }
}