import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY sozlanmagan" }, { status: 500 });
    }

    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;
    const examJsonStr = formData.get("examConfig") as string;
    const taskJsonStr = formData.get("task") as string;
    const dialogueHistoryStr = formData.get("dialogueHistory") as string | null;
    const chosenTopicStr = formData.get("chosenTopic") as string | null;

    if (!examJsonStr || !taskJsonStr) {
      return NextResponse.json({ error: "Imtihon ma'lumotlari to'liq emas" }, { status: 400 });
    }

    const examConfig = JSON.parse(examJsonStr);
    const task = JSON.parse(taskJsonStr);
    const dialogueHistory = dialogueHistoryStr ? JSON.parse(dialogueHistoryStr) : [];
    const chosenTopic = chosenTopicStr ? JSON.parse(chosenTopicStr) : null;

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

    const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

    if (audioFile && audioFile.size > 0) {
      const arrayBuffer = await audioFile.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuffer).toString("base64");
      const cleanMimeType = (audioFile.type || "audio/webm").split(";")[0];

      parts.push({
        inlineData: {
          mimeType: cleanMimeType,
          data: base64Audio,
        },
      });
    }

    const criteriaList = examConfig.criteria
      .map(
        (c: { name: string; maxPoints: number; description: string; vetoOnZero?: boolean }) =>
          `- ${c.name} (max ${c.maxPoints} ball): ${c.description}${c.vetoOnZero ? " [VETO: 0 ball bo'lsa qism bekor bo'ladi]" : ""}`
      )
      .join("\n");

    const activeInstruction = chosenTopic ? `${chosenTopic.titleDe}: ${chosenTopic.instructionDe}` : task.instructionDe;
    const activeBullets = chosenTopic ? chosenTopic.bulletPoints : task.bulletPoints;

    let visualContext = "";
    if (task.chartData) {
      visualContext = `\nGRAFIK MA'LUMOTLARI (Nomzod ushbu raqam va tendensiyalarni to'g'ri aytishi kerak):
Sarlavha: ${task.chartData.titleDe} (${task.chartData.unit})
Kategoriyalar: ${task.chartData.labels.join(", ")}
Ma'lumotlar: ${task.chartData.series.map((s: { name: string; values: number[] }) => `${s.name}: [${s.values.join(", ")}]`).join(" | ")}`;
    }
    if (task.visualScene) {
      visualContext += `\nRASM TAFSILOTI (ÖSD Bildbeschreibung - nomzod shu rasmni tasvirlashi kerak):
Rasm sarlavhasi: ${task.visualScene.titleDe}
Rasmda nima bor: ${task.visualScene.elementsSummaryForAi}`;
    }

    const promptText = `Imtihon: ${examConfig.provider}
Daraja: ${examConfig.level}
Umumiy maksimal ball: ${examConfig.maxScore} (O'tish chegarasi: ${examConfig.passingScore})
Topshiriq (${task.partLabel} - ${task.title}):
${activeInstruction}
Punktlar: ${activeBullets.join(", ")}${visualContext}

Rasmiy mezonlar:
${criteriaList}

${
  dialogueHistory.length > 0
    ? `Dialog tarixi (qo'shimcha kontekst sifatida):\n${dialogueHistory
        .map((m: { role: string; text: string }) => `${m.role}: ${m.text}`)
        .join("\n")}`
    : ""
}

Iltimos, nomzodning audio nutqini (talaffuz, pauzalar, urg'u, grammatika, leksika va barcha punktlarning yoritilishini) qat'iy rasmiy mezonlar asosida tahlil qilib, FAQAT quyidagi JSON tuzilishida javob qaytar:

{
  "transcript": "Nomzodning aytgan gaplari (pauzalar [Pause] yoki ikkilanishlar (ähm) bilan)",
  "total_score": 0,
  "max_score": ${examConfig.maxScore},
  "passed": true,
  "estimated_level": "Masalan: B2 (yoki TDN 4)",
  "criteria_breakdown": [
    {
      "criterion": "Mezon nomi",
      "score": 0,
      "max_score": 0,
      "grade_band": "A / B / C / D / E",
      "comment_uz": "O'zbek tilida aniq tahlil..."
    }
  ],
  "error_corrections": [
    {
      "spoken": "Nomzod aytgan xato yoki oddiy gap",
      "corrected": "Grammatik to'g'ri variant",
      "upgraded_version": "Imtihon darajasiga mos chiroyli akademik/tabiiy variant",
      "explanation_uz": "Xato sababi (artikl, so'z tartibi, fe'l boshqaruvi va h.k.)"
    }
  ],
  "pronunciation_and_fluency_uz": "Talaffuz (ch, r, ü, ö, so'z oxirlari), intonatsiya va nutq ravonligi bo'yicha alohida batafsil tahlil",
  "recommendations_uz": {
    "strengths": ["Kuchli tomonlar..."],
    "critical_focus_areas": ["Oxirida aynan nimalarga e'tibor berishi shart..."],
    "recommended_redemittel": [
      { "phrase": "Nemischa tayyor ibora (Redemittel)", "usage_uz": "Qayerda va qanday ishlatilishi" }
    ],
    "next_step_plan": ["1-qadam...", "2-qadam...", "3-qadam..."]
  }
}`;

    parts.push({ text: promptText });

    const systemInstruction = `Siz sertifikatlangan nemis tili (DaF) imtihonchisisiz (Goethe, telc, TestDaF, ÖSD eksperti).
Barcha ballar rasmiy mezonlarga qat'iy mos bo'lishi, barcha izoh va tavsiyalar esa o'quvchiga tushunarli, motivatsion va aniq O'ZBEK tilida yozilishi shart. Nemischa misollar va Redemittel iboralar nemis tilida qoladi. Agar grafik yoki rasm berilgan bo'lsa, nomzod grafikdagi raqam/tendensiyalarni yoki rasmdagi detallarni to'g'ri aytganini albatta tekshiring.`;

    const response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
      },
    });

    const rawText = response.text || "{}";
    const parsed = JSON.parse(rawText);

    return NextResponse.json(parsed);
  } catch (err: unknown) {
    console.error("Evaluate API error:", err);
    return NextResponse.json(
      { error: "Javobni baholashda xatolik yuz berdi. Audio juda qisqa yoki API limiti tugagan bo'lishi mumkin." },
      { status: 500 }
    );
  }
}