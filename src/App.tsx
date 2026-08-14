import { useState, useEffect } from "react";
import {
  Mic,
  UploadCloud,
  FileAudio,
  Sparkles,
  Loader2,
  Volume2,
  CheckCircle2,
  AlertCircle,
  History,
  Languages,
  Wand2,
} from "lucide-react";
import AudioRecorder from "./components/AudioRecorder";
import AudioUploader from "./components/AudioUploader";
import TranscriptionOptions from "./components/TranscriptionOptions";
import TranscriptionViewer from "./components/TranscriptionViewer";
import TranscriptionHistory from "./components/TranscriptionHistory";
import { TranscriptionRecord, TranscriptionSettings, AudioProcessingState } from "./types";
import { blobToBase64 } from "./utils/audioUtils";

const LOCAL_STORAGE_KEY = "audio_transcriptions_history_v1";

export default function App() {
  const [activeInputTab, setActiveInputTab] = useState<"microphone" | "upload">("microphone");
  const [settings, setSettings] = useState<TranscriptionSettings>({
    language: "Español",
    mode: "accurate",
    customPrompt: "",
    enableLiveSpeechPreview: true,
  });

  const [processingState, setProcessingState] = useState<AudioProcessingState>({
    isProcessing: false,
    progressMessage: "",
    error: null,
  });

  const [records, setRecords] = useState<TranscriptionRecord[]>([]);
  const [currentRecord, setCurrentRecord] = useState<TranscriptionRecord | null>(null);
  const [isProcessingAI, setIsProcessingAI] = useState(false);

  // Load history from localStorage on initial mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setRecords(parsed);
        if (parsed.length > 0) {
          setCurrentRecord(parsed[0]);
        }
      }
    } catch (e) {
      console.error("Error reading localStorage:", e);
    }
  }, []);

  // Save history to localStorage
  const saveRecords = (newRecords: TranscriptionRecord[]) => {
    setRecords(newRecords);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newRecords));
    } catch (e) {
      console.error("Error saving to localStorage:", e);
    }
  };

  // Perform Gemini transcription via Express backend /api/transcribe
  const handleTranscribeAudio = async (
    audioBlob: Blob,
    durationSeconds: number,
    sourceType: "microphone" | "file",
    fileName?: string
  ) => {
    setProcessingState({
      isProcessing: true,
      progressMessage: "Codificando audio y preparando modelo Gemini...",
      error: null,
    });

    try {
      const base64Audio = await blobToBase64(audioBlob);

      setProcessingState((prev) => ({
        ...prev,
        progressMessage: "Transcribiendo con IA Gemini 3.7 Flash...",
      }));

      const response = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64: base64Audio,
          mimeType: audioBlob.type || "audio/webm",
          language: settings.language,
          mode: settings.mode,
          customPrompt: settings.customPrompt,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || "Error al procesar la transcripción");
      }

      const audioUrl = URL.createObjectURL(audioBlob);

      const newRecord: TranscriptionRecord = {
        id: "tr-" + Date.now(),
        title:
          fileName ||
          (sourceType === "microphone"
            ? `Grabación ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
            : "Archivo de Audio"),
        transcript: data.transcript,
        createdAt: new Date().toISOString(),
        durationSeconds: durationSeconds || 1,
        sourceType,
        fileName,
        fileSizeBytes: audioBlob.size,
        mimeType: audioBlob.type || "audio/webm",
        language: settings.language,
        mode: settings.mode,
        audioUrl,
      };

      const updated = [newRecord, ...records];
      saveRecords(updated);
      setCurrentRecord(newRecord);

      setProcessingState({
        isProcessing: false,
        progressMessage: "",
        error: null,
      });
    } catch (err: any) {
      console.error("Transcription error:", err);
      setProcessingState({
        isProcessing: false,
        progressMessage: "",
        error: err.message || "Error al conectar con el servidor de transcripción",
      });
    }
  };

  // AI assistant tools handler (/api/process-text)
  const handleAIAction = async (action: string, targetLanguage?: string) => {
    if (!currentRecord) return;
    setIsProcessingAI(true);

    try {
      const response = await fetch("/api/process-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: currentRecord.transcript,
          action,
          targetLanguage,
        }),
      });

      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || "Error al procesar el texto con IA");
      }

      setIsProcessingAI(false);
      return data.result as string;
    } catch (err: any) {
      setIsProcessingAI(false);
      alert(err.message || "Error al ejecutar la acción de IA");
    }
  };

  const handleUpdateTranscript = (id: string, newText: string) => {
    const updated = records.map((r) => (r.id === id ? { ...r, transcript: newText } : r));
    saveRecords(updated);
    if (currentRecord && currentRecord.id === id) {
      setCurrentRecord({ ...currentRecord, transcript: newText });
    }
  };

  const handleDeleteRecord = (id: string) => {
    const updated = records.filter((r) => r.id !== id);
    saveRecords(updated);
    if (currentRecord?.id === id) {
      setCurrentRecord(updated[0] || null);
    }
  };

  const handleClearAllHistory = () => {
    saveRecords([]);
    setCurrentRecord(null);
  };

  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white font-sans antialiased relative overflow-x-hidden">
      {/* Ambient background glow orbs for frosted glass effect */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl" />
      </div>

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#05060f]/70 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 border border-white/20">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-base sm:text-lg tracking-tight text-white flex items-center gap-2">
                <span>Audio a Texto</span>
                <span className="text-[10px] uppercase font-semibold tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-0.5 rounded-full backdrop-blur-md">
                  AI Transcriber
                </span>
              </h1>
              <p className="text-xs text-gray-400 hidden sm:block">
                Grabación de voz en vivo y subida de archivos de audio con IA
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 text-xs text-gray-300 bg-white/5 border border-white/10 px-3.5 py-2 rounded-2xl backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Desarrollado con Gemini 3.7 Flash</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6 relative z-10">
        {/* Processing Banner */}
        {processingState.isProcessing && (
          <div className="backdrop-blur-xl bg-indigo-600/15 border border-indigo-400/40 rounded-3xl p-5 sm:p-6 flex items-center gap-4 text-indigo-200 shadow-2xl shadow-indigo-950/50">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-400 shrink-0" />
            <div className="space-y-0.5">
              <p className="text-sm sm:text-base font-bold text-white">Transcribiendo Audio...</p>
              <p className="text-xs sm:text-sm text-indigo-300">{processingState.progressMessage}</p>
            </div>
          </div>
        )}

        {/* Error Banner */}
        {processingState.error && (
          <div className="backdrop-blur-xl bg-rose-500/15 border border-rose-500/30 rounded-3xl p-5 flex items-start gap-3.5 text-rose-200 shadow-2xl">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm space-y-1">
              <p className="font-bold text-rose-100">Ocurrió un error</p>
              <p>{processingState.error}</p>
            </div>
          </div>
        )}

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Audio Inputs & Settings (5 Cols on large screens) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Input Selection Tabs */}
            <div className="backdrop-blur-xl bg-white/5 border border-white/10 p-1.5 rounded-3xl flex items-center gap-1.5 shadow-2xl">
              <button
                type="button"
                onClick={() => setActiveInputTab("microphone")}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeInputTab === "microphone"
                    ? "bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-lg shadow-rose-500/25 border border-white/20"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Mic className="w-4 h-4" />
                <span>Grabar en Vivo</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveInputTab("upload")}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeInputTab === "upload"
                    ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25 border border-white/20"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                <span>Subir Archivo</span>
              </button>
            </div>

            {/* Active Input Component */}
            {activeInputTab === "microphone" ? (
              <AudioRecorder
                onAudioRecorded={(blob, duration) =>
                  handleTranscribeAudio(blob, duration, "microphone")
                }
                disabled={processingState.isProcessing}
              />
            ) : (
              <AudioUploader
                onAudioUploaded={(file, duration) =>
                  handleTranscribeAudio(file, duration, "file", file.name)
                }
                disabled={processingState.isProcessing}
              />
            )}

            {/* Transcription Configuration Panel */}
            <TranscriptionOptions
              settings={settings}
              onChange={setSettings}
              disabled={processingState.isProcessing}
            />

            {/* History List on Desktop/Mobile */}
            <TranscriptionHistory
              records={records}
              activeId={currentRecord?.id || null}
              onSelectRecord={(rec) => setCurrentRecord(rec)}
              onDeleteRecord={handleDeleteRecord}
              onClearAll={handleClearAllHistory}
            />
          </div>

          {/* Right Column: Transcription Studio / Viewer (7 Cols on large screens) */}
          <div className="lg:col-span-7 space-y-6">
            {currentRecord ? (
              <TranscriptionViewer
                record={currentRecord}
                onUpdateTranscript={handleUpdateTranscript}
                onProcessAIAction={handleAIAction}
                isProcessingAI={isProcessingAI}
              />
            ) : (
              /* Empty state workspace */
              <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-8 sm:p-12 text-center flex flex-col items-center justify-center min-h-[440px] space-y-5 shadow-2xl">
                <div className="w-16 h-16 rounded-3xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-500/20">
                  <FileAudio className="w-8 h-8" />
                </div>
                <div className="max-w-md space-y-1.5">
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    Tu Transcripción Aparecerá Aquí
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
                    Usa el botón de micrófono para grabar tu voz en vivo o arrastra un archivo de audio (MP3, WAV, M4A, etc.) para convertirlo en texto con puntuación y alta fidelidad.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-xl pt-3 text-left">
                  <div className="bg-white/5 border border-white/10 p-4 rounded-2xl backdrop-blur-md">
                    <p className="text-xs font-bold text-white">🎤 Grabación en Vivo</p>
                    <p className="text-[11px] text-gray-400 mt-1">Captura audio directo desde tu micrófono con espectro en tiempo real.</p>
                  </div>
                  <div className="bg-white/5 border border-white/10 p-4 rounded-2xl backdrop-blur-md">
                    <p className="text-xs font-bold text-white">📁 Subida de Archivos</p>
                    <p className="text-[11px] text-gray-400 mt-1">Compatible con MP3, WAV, M4A, OGG, FLAC y más.</p>
                  </div>
                  <div className="bg-white/5 border border-white/10 p-4 rounded-2xl backdrop-blur-md">
                    <p className="text-xs font-bold text-white">✨ Herramientas IA</p>
                    <p className="text-[11px] text-gray-400 mt-1">Resumen, puntos clave, traducción y exportación múltiple.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#05060f]/80 backdrop-blur-xl py-4 mt-auto relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center text-xs text-gray-400 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Audio a Texto • Transcriptor de Voz con Inteligencia Artificial</span>
          <span>Potenciado por Gemini 3.7 Flash</span>
        </div>
      </footer>
    </div>
  );
}
