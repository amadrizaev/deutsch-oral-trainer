import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;

function pcmToWav(pcmBuffer: Buffer, sampleRate = 24000, channels = 1, bitDepth = 16): Buffer {
  // Oxiridagi kichik shovqinni yo'qotish uchun 15ms yumshoq fade-out
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.015), Math.floor(pcmBuffer.length / 2));
  const outPcm = Buffer.from(pcmBuffer);
  for (let i = 0; i < fadeSamples; i++) {
    const offset = outPcm.length - (fadeSamples - i) * 2;
    if (offset >= 0 && offset + 1 < outPcm.length) {
      const sample = outPcm.readInt16LE(offset);
      const gain = (fadeSamples - 1 - i) / fadeSamples;
      outPcm.writeInt16LE(Math.round(sample * gain), offset);
    }
  }

  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + outPcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitDepth, 34);
  header.write("data", 36);
  header.writeUInt32LE(outPcm.length, 40);

  return Buffer.concat([header, outPcm]);
}

async function callGeminiTts(apiKey: string, model: string, text: string, voiceName: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  return fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    }),
  });
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY sozlanmagan" }, { status: 500 });
    }

    const { text, voiceName = "Kore" } = await req.json();
    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Matn bo'sh" }, { status: 400 });
    }

    const primaryModel = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";
    let res = await callGeminiTts(apiKey, primaryModel, text, voiceName);

    if (!res.ok) {
      res = await callGeminiTts(apiKey, "gemini-3.8-flash-lite-tts", text, voiceName);
    }

    if (!res.ok) {
      const errBody = await res.text();
      console.error("Gemini TTS error:", errBody);
      return NextResponse.json({ error: "TTS xizmatida xatolik" }, { status: 502 });
    }

    const data = await res.json();
    const inlineData = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;

    if (!inlineData?.data) {
      return NextResponse.json({ error: "Audio olinmadi" }, { status: 502 });
    }

    const audioBuf = Buffer.from(inlineData.data, "base64");
    const mime = (inlineData.mimeType || "").toLowerCase();
    const rateMatch = mime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;

    const wavBuffer = mime.includes("wav") ? audioBuf : pcmToWav(audioBuf, sampleRate, 1, 16);

    return new NextResponse(new Uint8Array(wavBuffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("TTS route error:", err);
    return NextResponse.json({ error: "Server xatoligi" }, { status: 500 });
  }
}