import { NextRequest, NextResponse } from "next/server";
import { extractMedicalInfo } from "@/lib/ai-extractor";
import { FollowUpQA, LanguageCode } from "@/types/intake";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      transcript?: string;
      followUpQA?: FollowUpQA[];
      language?: LanguageCode;
    };

    const transcript = body.transcript?.trim() ?? "";
    if (!transcript) {
      return NextResponse.json(
        { error: "Please provide a symptom description or transcript before analyzing." },
        { status: 400 }
      );
    }

    const result = await extractMedicalInfo({
      transcript,
      followUpQA: Array.isArray(body.followUpQA) ? body.followUpQA : [],
      language: body.language ?? "en",
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Extraction API error:", error);
    return NextResponse.json(
      { error: "Unable to analyze symptoms right now. Please try again." },
      { status: 500 }
    );
  }
}
