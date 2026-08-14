import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Set payload limit to 50MB for handling long audio files
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Lazy initialize GenAI instance
let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not configured");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Transcribe audio endpoint
app.post("/api/transcribe", async (req, res) => {
  try {
    const {
      audioBase64,
      mimeType = "audio/webm",
      language = "auto",
      mode = "accurate", // 'accurate', 'timestamps', 'dialogue', 'summary'
      customPrompt = "",
    } = req.body;

    if (!audioBase64) {
      return res.status(400).json({ error: "No se recibió información de audio (audioBase64 requerido)." });
    }

    const ai = getGenAI();

    // Clean base64 string if it includes data URL prefix
    let cleanBase64 = audioBase64;
    let resolvedMime = mimeType;
    if (audioBase64.includes(";base64,")) {
      const parts = audioBase64.split(";base64,");
      resolvedMime = parts[0].replace("data:", "") || mimeType;
      cleanBase64 = parts[1];
    }

    // Normalize common audio mime types for Gemini
    if (resolvedMime.includes("webm")) resolvedMime = "audio/webm";
    else if (resolvedMime.includes("mp3") || resolvedMime.includes("mpeg")) resolvedMime = "audio/mp3";
    else if (resolvedMime.includes("wav")) resolvedMime = "audio/wav";
    else if (resolvedMime.includes("ogg")) resolvedMime = "audio/ogg";
    else if (resolvedMime.includes("m4a") || resolvedMime.includes("aac") || resolvedMime.includes("mp4")) resolvedMime = "audio/mp4";
    else if (resolvedMime.includes("flac")) resolvedMime = "audio/flac";

    let instructionDetails = "";
    if (mode === "timestamps") {
      instructionDetails = "Incluye marcas de tiempo aproximadas al inicio de cada segmento o párrafo relevante (formato [mm:ss]).";
    } else if (mode === "dialogue") {
      instructionDetails = "Detecta y etiqueta a los distintos interlocutores claramente (ejemplo: 'Hablante 1:', 'Hablante 2:' o por nombres si se mencionan en la conversación).";
    } else if (mode === "clean") {
      instructionDetails = "Transcribe de manera limpia eliminando muletillas innecesarias ('ehhh', 'este', 'mmm', repeticiones accidentales) pero manteniendo el significado exacto.";
    }

    const languageInstruction =
      language && language !== "auto"
        ? `El idioma principal del audio es ${language}. Si hay términos en otros idiomas, transcríbelos fielmente.`
        : "Detecta automáticamente el idioma del audio y transcribe en ese mismo idioma original.";

    const promptText = `Eres un transcriptor profesional de audio de alta precisión.
Tu tarea es escuchar el archivo de audio adjunto y convertir cada palabra en texto con ortografía, acentuación, puntuación (puntos, comas, signos de interrogación y exclamación) y formato de párrafos impecables.

Reglas:
1. ${languageInstruction}
2. ${instructionDetails}
3. ${customPrompt ? `Contexto o instrucciones adicionales del usuario: "${customPrompt}"` : ""}
4. Si el audio contiene ruido de fondo, música o pausas, ignora los ruidos y concéntrate únicamente en la voz hablada.
5. Si una palabra es inaudible o dudosa, contextualízala lógicamente o añade [inaudible].
6. Devuelve la transcripción estructurada en párrafos legibles.`;

    const audioPart = {
      inlineData: {
        mimeType: resolvedMime,
        data: cleanBase64,
      },
    };

    const textPart = {
      text: promptText,
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: { parts: [audioPart, textPart] },
    });

    const transcript = response.text || "";

    res.json({
      success: true,
      transcript: transcript.trim(),
      mimeType: resolvedMime,
    });
  } catch (error: any) {
    console.error("Error transcribing audio:", error);
    res.status(500).json({
      error: error.message || "Error al procesar la transcripción del audio",
    });
  }
});

// AI Text Assistant endpoint (Summarize, translate, extract keypoints, format, etc.)
app.post("/api/process-text", async (req, res) => {
  try {
    const { text, action, targetLanguage } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ error: "El texto es requerido" });
    }

    const ai = getGenAI();
    let prompt = "";

    switch (action) {
      case "summary":
        prompt = `Genera un resumen ejecutivo claro y conciso del siguiente texto transcripto, destacando las ideas principales:\n\n${text}`;
        break;
      case "keypoints":
        prompt = `Extrae los puntos clave, decisiones y tareas/acciones pendientes en formato de lista con viñetas claras del siguiente texto transcripto:\n\n${text}`;
        break;
      case "translate":
        prompt = `Traduce de manera natural y precisa el siguiente texto al idioma ${targetLanguage || "Español"}:\n\n${text}`;
        break;
      case "grammar":
        prompt = `Corrige la ortografía, gramática, puntuación y fluidez del siguiente texto transcripto, manteniendo intacto el significado original:\n\n${text}`;
        break;
      case "srt":
        prompt = `Convierte el siguiente texto transcripto en un archivo de subtítulos en formato estándar SRT con tiempos aproximados lógicos:\n\n${text}`;
        break;
      default:
        prompt = `Mejora y da formato profesional al siguiente texto transcripto:\n\n${text}`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
    });

    res.json({
      success: true,
      result: response.text || "",
    });
  } catch (error: any) {
    console.error("Error processing text:", error);
    res.status(500).json({
      error: error.message || "Error al procesar el texto con IA",
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Transcriber server running on http://localhost:${PORT}`);
  });
}

startServer();
