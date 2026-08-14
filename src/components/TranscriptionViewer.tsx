import { useState, useRef } from "react";
import {
  Copy,
  Check,
  Download,
  Search,
  Sparkles,
  FileText,
  Languages,
  CheckCheck,
  ListTodo,
  FileCode,
  Edit3,
  Eye,
  Loader2,
  Volume2,
  Share2,
} from "lucide-react";
import { TranscriptionRecord } from "../types";
import { downloadTextFile } from "../utils/audioUtils";

interface Props {
  record: TranscriptionRecord;
  onUpdateTranscript: (id: string, newText: string) => void;
  onProcessAIAction: (action: string, targetLanguage?: string) => Promise<string | void>;
  isProcessingAI: boolean;
}

export default function TranscriptionViewer({
  record,
  onUpdateTranscript,
  onProcessAIAction,
  isProcessingAI,
}: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(record.transcript);
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"transcript" | "summary" | "keypoints">("transcript");
  const [aiSummary, setAiSummary] = useState<string>(record.aiSummary || "");
  const [aiKeyPoints, setAiKeyPoints] = useState<string>(record.aiKeyPoints || "");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("English");
  const [showTranslateDropdown, setShowTranslateDropdown] = useState(false);
  const [showExportDropdown, setShowExportDropdown] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Stats calculation
  const wordCount = record.transcript.trim() ? record.transcript.trim().split(/\s+/).length : 0;
  const charCount = record.transcript.length;
  const estimatedReadTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const handleCopy = async (textToCopy: string) => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error("Failed to copy:", e);
    }
  };

  const handleSaveEdit = () => {
    onUpdateTranscript(record.id, editedText);
    setIsEditing(false);
  };

  const handleAIAction = async (action: string, lang?: string) => {
    const result = await onProcessAIAction(action, lang);
    if (typeof result === "string") {
      if (action === "summary") {
        setAiSummary(result);
        setActiveTab("summary");
      } else if (action === "keypoints") {
        setAiKeyPoints(result);
        setActiveTab("keypoints");
      } else if (action === "grammar" || action === "translate") {
        setEditedText(result);
        onUpdateTranscript(record.id, result);
      }
    }
  };

  const exportAs = (format: "txt" | "md" | "json" | "srt") => {
    const baseName = (record.title || "transcripcion").replace(/\s+/g, "_").toLowerCase();
    if (format === "txt") {
      downloadTextFile(record.transcript, `${baseName}.txt`);
    } else if (format === "md") {
      const mdContent = `# ${record.title}\n\n**Fecha:** ${new Date(record.createdAt).toLocaleString()}\n**Fuente:** ${record.sourceType === "microphone" ? "Grabación de Micrófono" : "Archivo de Audio"}\n\n## Transcripción\n\n${record.transcript}\n\n${aiSummary ? `## Resumen\n\n${aiSummary}\n\n` : ""}${aiKeyPoints ? `## Puntos Clave\n\n${aiKeyPoints}\n` : ""}`;
      downloadTextFile(mdContent, `${baseName}.md`, "text/markdown;charset=utf-8");
    } else if (format === "json") {
      const jsonContent = JSON.stringify(
        {
          ...record,
          aiSummary,
          aiKeyPoints,
        },
        null,
        2
      );
      downloadTextFile(jsonContent, `${baseName}.json`, "application/json;charset=utf-8");
    } else if (format === "srt") {
      handleAIAction("srt").then((res) => {
        if (typeof res === "string") {
          downloadTextFile(res, `${baseName}.srt`, "text/plain;charset=utf-8");
        }
      });
    }
    setShowExportDropdown(false);
  };

  // Highlight search matches
  const renderHighlightedTranscript = () => {
    if (!searchQuery.trim()) {
      return (
        <div className="whitespace-pre-wrap leading-relaxed text-slate-200 text-sm sm:text-base selection:bg-indigo-500 selection:text-white">
          {record.transcript}
        </div>
      );
    }

    const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    const parts = record.transcript.split(regex);

    return (
      <div className="whitespace-pre-wrap leading-relaxed text-slate-200 text-sm sm:text-base">
        {parts.map((part, i) =>
          regex.test(part) ? (
            <mark key={i} className="bg-amber-400/30 text-amber-200 font-semibold px-0.5 rounded">
              {part}
            </mark>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </div>
    );
  };

  return (
    <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
      {/* Top Bar / Metadata */}
      <div className="p-5 sm:p-6 border-b border-white/10 bg-white/5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">{record.title}</h2>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/25 font-medium backdrop-blur-md">
              {record.sourceType === "microphone" ? "Micrófono en Vivo" : "Archivo de Audio"}
            </span>
          </div>
          <p className="text-xs text-gray-400">
            {new Date(record.createdAt).toLocaleString("es-ES", {
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            • <span className="font-mono text-gray-300">{wordCount}</span> palabras •{" "}
            <span className="font-mono text-gray-300">{charCount}</span> caracteres • ~{estimatedReadTimeMinutes} min de lectura
          </p>
        </div>

        {/* Audio Player if available */}
        {record.audioUrl && (
          <div className="flex items-center gap-2 bg-white/5 px-3.5 py-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
            <Volume2 className="w-4 h-4 text-indigo-400" />
            <audio ref={audioRef} controls src={record.audioUrl} className="h-8 max-w-[220px] text-xs opacity-90" />
          </div>
        )}
      </div>

      {/* AI Assistant Ribbon */}
      <div className="bg-white/5 border-b border-white/10 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs backdrop-blur-md">
        <div className="flex items-center gap-1.5 text-gray-300 font-medium">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden sm:inline">Herramientas IA:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleAIAction("summary")}
            disabled={isProcessingAI}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-200 hover:text-white border border-white/10 transition-all disabled:opacity-50 cursor-pointer backdrop-blur-md"
          >
            {isProcessingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5 text-indigo-400" />}
            <span>Resumir</span>
          </button>

          <button
            type="button"
            onClick={() => handleAIAction("keypoints")}
            disabled={isProcessingAI}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-200 hover:text-white border border-white/10 transition-all disabled:opacity-50 cursor-pointer backdrop-blur-md"
          >
            <ListTodo className="w-3.5 h-3.5 text-emerald-400" />
            <span>Puntos Clave</span>
          </button>

          <button
            type="button"
            onClick={() => handleAIAction("grammar")}
            disabled={isProcessingAI}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-200 hover:text-white border border-white/10 transition-all disabled:opacity-50 cursor-pointer backdrop-blur-md"
          >
            <CheckCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>Mejorar Gramática</span>
          </button>

          {/* Translate Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTranslateDropdown(!showTranslateDropdown)}
              disabled={isProcessingAI}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-200 hover:text-white border border-white/10 transition-all disabled:opacity-50 cursor-pointer backdrop-blur-md"
            >
              <Languages className="w-3.5 h-3.5 text-blue-400" />
              <span>Traducir</span>
            </button>

            {showTranslateDropdown && (
              <div className="absolute right-0 mt-2 w-36 bg-[#0d1024]/95 border border-white/15 rounded-2xl shadow-2xl z-30 py-1.5 overflow-hidden backdrop-blur-xl">
                {["Inglés", "Español", "Francés", "Alemán", "Portugués", "Italiano"].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setShowTranslateDropdown(false);
                      handleAIAction("translate", lang);
                    }}
                    className="w-full text-left px-3.5 py-1.5 text-xs text-gray-300 hover:bg-indigo-600 hover:text-white transition-colors cursor-pointer"
                  >
                    {lang}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs navigation & search/action controls */}
      <div className="p-3 sm:px-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-white/5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("transcript")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "transcript"
                ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25 border border-white/20"
                : "text-gray-400 hover:text-white hover:bg-white/10"
            }`}
          >
            Transcripción
          </button>

          {aiSummary && (
            <button
              type="button"
              onClick={() => setActiveTab("summary")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "summary"
                  ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25 border border-white/20"
                  : "text-gray-400 hover:text-white hover:bg-white/10"
              }`}
            >
              <FileText className="w-3 h-3" />
              <span>Resumen</span>
            </button>
          )}

          {aiKeyPoints && (
            <button
              type="button"
              onClick={() => setActiveTab("keypoints")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "keypoints"
                  ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25 border border-white/20"
                  : "text-gray-400 hover:text-white hover:bg-white/10"
              }`}
            >
              <ListTodo className="w-3 h-3" />
              <span>Puntos Clave</span>
            </button>
          )}
        </div>

        {/* Search and Edit/Copy/Export controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {activeTab === "transcript" && (
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3" />
              <input
                type="text"
                placeholder="Buscar palabra..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-32 sm:w-44 bg-white/5 border border-white/15 text-white placeholder-gray-500 rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-md"
              />
            </div>
          )}

          {activeTab === "transcript" && (
            <button
              type="button"
              onClick={() => {
                if (isEditing) {
                  handleSaveEdit();
                } else {
                  setEditedText(record.transcript);
                  setIsEditing(true);
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer backdrop-blur-md ${
                isEditing
                  ? "bg-emerald-600/20 text-emerald-300 border-emerald-500/40"
                  : "bg-white/5 text-gray-300 border-white/10 hover:bg-white/10 hover:text-white"
              }`}
            >
              {isEditing ? <Eye className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
              <span>{isEditing ? "Guardar" : "Editar"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              handleCopy(
                activeTab === "transcript"
                  ? record.transcript
                  : activeTab === "summary"
                  ? aiSummary
                  : aiKeyPoints
              )
            }
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10 hover:text-white transition-all cursor-pointer backdrop-blur-md"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copiado" : "Copiar"}</span>
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportDropdown(!showExportDropdown)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white shadow-md shadow-indigo-500/25 border border-white/20 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar</span>
            </button>

            {showExportDropdown && (
              <div className="absolute right-0 mt-2 w-48 bg-[#0d1024]/95 border border-white/15 rounded-2xl shadow-2xl z-30 py-1.5 overflow-hidden backdrop-blur-xl">
                <button
                  type="button"
                  onClick={() => exportAs("txt")}
                  className="w-full text-left px-3.5 py-2 text-xs text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-gray-400" />
                  <span>Texto Plano (.txt)</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportAs("md")}
                  className="w-full text-left px-3.5 py-2 text-xs text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <FileCode className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Markdown (.md)</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportAs("srt")}
                  className="w-full text-left px-3.5 py-2 text-xs text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Subtítulos (.srt)</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportAs("json")}
                  className="w-full text-left px-3.5 py-2 text-xs text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Datos JSON (.json)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-6 sm:p-8 min-h-[300px] max-h-[560px] overflow-y-auto space-y-4">
        {activeTab === "transcript" && (
          <div>
            {isEditing ? (
              <textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                className="w-full h-80 bg-white/5 border border-indigo-400/50 text-white rounded-2xl p-4 text-sm sm:text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-400/40 backdrop-blur-md"
              />
            ) : (
              renderHighlightedTranscript()
            )}
          </div>
        )}

        {activeTab === "summary" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
              <FileText className="w-4 h-4" />
              <span>Resumen Ejecutivo Generado por IA</span>
            </div>
            <div className="whitespace-pre-wrap leading-relaxed text-gray-200 text-sm sm:text-base bg-white/5 p-5 rounded-2xl border border-white/10 backdrop-blur-md">
              {aiSummary}
            </div>
          </div>
        )}

        {activeTab === "keypoints" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
              <ListTodo className="w-4 h-4" />
              <span>Puntos Clave y Tareas Pendientes</span>
            </div>
            <div className="whitespace-pre-wrap leading-relaxed text-gray-200 text-sm sm:text-base bg-white/5 p-5 rounded-2xl border border-white/10 backdrop-blur-md">
              {aiKeyPoints}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
