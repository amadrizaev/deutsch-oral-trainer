import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY sozlanmagan" }, { status: 500 });
    }

    const { provider, level, taskInstruction, partnerCard, history, userMessage } = await req.json();

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

    const cardContext = partnerCard
      ? `\nDeine Rollenkarte:
- Deine Rolle: ${partnerCard.partnerRoleDe}
- Deine Haltung / Argumente: ${partnerCard.partnerStanceDe}`
      : "";

    const systemPrompt = `Du bist ein freundlicher, aber realistischer Prüfungspartner / Prüfer bei der mündlichen Deutschprüfung "${provider}" auf dem Niveau "${level}".
Aufgabe: ${taskInstruction}${cardContext}

Regeln:
1. Antworte IMMER auf Deutsch, passend zum Niveau ${level} (bei A1/A2 sehr einfach und langsam, bei B2/C1 differenziert mit höflichen Gegenargumenten gemäß deiner Rollenkarte).
2. Halte deine Antworten kurz und natürlich (2 bis 4 Sätze), damit der Kandidat viel Sprechzeit hat.
3. Stelle am Ende oft eine passende Rückfrage oder bringe einen realistischen Einwand.
4. Korrigiere den Kandidaten während des Gesprächs NICHT direkt — bleib in deiner Rolle!`;

    const conversationText = (history || [])
      .map((m: { role: string; text: string }) => `${m.role === "partner" ? "Prüfer" : "Kandidat"}: ${m.text}`)
      .join("\n");

    const prompt = `${conversationText}\nKandidat: ${userMessage}\n\nAntworte jetzt als Prüfer/Partner (nur den gesprochenen deutschen Text):`;

    const response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { systemInstruction: systemPrompt },
    });

    return NextResponse.json({ reply: response.text?.trim() || "Entschuldigung, könnten Sie das wiederholen?" });
  } catch (err: unknown) {
    console.error("Partner API error:", err);
    return NextResponse.json({ error: "AI suhbatdoshda xatolik yuz berdi" }, { status: 500 });
  }
}