import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio");
    const language = String(formData.get("language") ?? "ta");

    if (!audioFile || !(audioFile instanceof Blob)) {
      return NextResponse.json({ error: "No audio recording provided." }, { status: 400 });
    }

    // 1. Prefer OpenAI Whisper if configured (supports Tamil-English code-switching well with prompt)
    const openAiKey = process.env.OPENAI_API_KEY;
    if (openAiKey) {
      const whisperForm = new FormData();
      whisperForm.append("file", audioFile, "intake-audio.webm");
      whisperForm.append("model", "whisper-1");
      whisperForm.append(
        "prompt",
        language === "ta"
          ? "Patient speaking Tamil and English mixed (Tanglish), e.g., Doctor, enakku three days ah fever irukku."
          : language === "hi"
            ? "Patient speaking Hindi and English mixed (Hinglish), e.g., Doctor, mujhe teen din se bukhar hai."
            : "Patient describing medical symptoms in English."
      );

      const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${openAiKey}` },
        body: whisperForm,
      });

      if (res.ok) {
        const data = (await res.json()) as { text?: string };
        return NextResponse.json({
          transcript: data.text ?? "",
          provider: "openai-whisper",
        });
      }
    }

    // 2. Fallback to Gemini multimodal audio transcription if GEMINI_API_KEY is configured
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      const buffer = Buffer.from(await audioFile.arrayBuffer());
      const base64Audio = buffer.toString("base64");
      const mimeType = audioFile.type || "audio/webm";

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `Transcribe this patient voice recording accurately. Preserve code-switching (such as Tamil-English / Tanglish or Hindi-English) in clean readable text without translating away medical meaning. Return only the verbatim transcript.`,
                  },
                  {
                    inlineData: {
                      mimeType,
                      data: base64Audio,
                    },
                  },
                ],
              },
            ],
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const transcript = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        return NextResponse.json({
          transcript: transcript.trim(),
          provider: "gemini-audio",
        });
      }
    }

    return NextResponse.json({
      transcript: "",
      provider: "demo",
      fallbackRequired: true,
      message: "No external speech API key configured; browser Web Speech API or Demo Voice is active.",
    });
  } catch (error) {
    console.error("Transcription error:", error);
    return NextResponse.json(
      { error: "Speech transcription failed. You can continue by editing or typing manually." },
      { status: 500 }
    );
  }
}
