import { Settings, Sparkles, Clock, Users, Wand2, Globe } from "lucide-react";
import { TranscriptionSettings, TranscriptionMode } from "../types";

interface Props {
  settings: TranscriptionSettings;
  onChange: (settings: TranscriptionSettings) => void;
  disabled?: boolean;
}

const LANGUAGES = [
  { code: "auto", label: "Detección Automática" },
  { code: "Español", label: "Español (ES/LATAM)" },
  { code: "English", label: "English (US/UK)" },
  { code: "Français", label: "Français" },
  { code: "Deutsch", label: "Deutsch" },
  { code: "Italiano", label: "Italiano" },
  { code: "Português", label: "Português" },
  { code: "日本語", label: "Japonés (日本語)" },
  { code: "中文", label: "Chino (Mandarin)" },
];

const MODES: { id: TranscriptionMode; title: string; desc: string; icon: any }[] = [
  {
    id: "accurate",
    title: "Estándar Fiel",
    desc: "Transcripción exacta con puntuación y formato",
    icon: Sparkles,
  },
  {
    id: "clean",
    title: "Sin Muletillas",
    desc: "Limpia pausas, 'ehmm', repeticiones y titubeos",
    icon: Wand2,
  },
  {
    id: "timestamps",
    title: "Con Marcas de Tiempo",
    desc: "Añade [00:15] al inicio de cada frase o párrafo",
    icon: Clock,
  },
  {
    id: "dialogue",
    title: "Identificar Hablantes",
    desc: "Separa e identifica 'Hablante 1', 'Hablante 2'",
    icon: Users,
  },
];

export default function TranscriptionOptions({ settings, onChange, disabled = false }: Props) {
  return (
    <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
          <Settings className="w-4 h-4 text-indigo-400" />
          <span>Configuración de Transcripción</span>
        </div>
        <span className="text-xs text-indigo-300 bg-indigo-500/15 px-3 py-1 rounded-full border border-indigo-500/25 font-medium backdrop-blur-md">
          Gemini 3.7 Flash AI
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Language selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-300 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-indigo-400" />
            <span>Idioma del audio</span>
          </label>
          <select
            value={settings.language}
            onChange={(e) => onChange({ ...settings, language: e.target.value })}
            disabled={disabled}
            className="w-full bg-[#0d1024]/90 border border-white/15 text-white rounded-2xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/50 focus:border-indigo-400 transition-all disabled:opacity-50 backdrop-blur-md cursor-pointer"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code} className="bg-[#05060f] text-white">
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        {/* Custom Context or Vocab */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Contexto o vocabulario especial (Opcional)</span>
          </label>
          <input
            type="text"
            placeholder="Ej: nombres propios, términos técnicos..."
            value={settings.customPrompt}
            onChange={(e) => onChange({ ...settings, customPrompt: e.target.value })}
            disabled={disabled}
            className="w-full bg-white/5 border border-white/15 text-white placeholder-gray-500 rounded-2xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/50 focus:border-indigo-400 transition-all disabled:opacity-50 backdrop-blur-md"
          />
        </div>
      </div>

      {/* Mode selectors */}
      <div className="space-y-2 pt-1">
        <label className="text-xs font-medium text-gray-300 block">Modo de Procesamiento</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {MODES.map((mode) => {
            const Icon = mode.icon;
            const isSelected = settings.mode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...settings, mode: mode.id })}
                className={`flex flex-col text-left p-3.5 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                  isSelected
                    ? "bg-indigo-600/20 border-indigo-400 text-white shadow-lg shadow-indigo-500/20"
                    : "bg-white/5 border-white/10 text-gray-400 hover:border-white/20 hover:text-gray-200 hover:bg-white/10"
                } disabled:opacity-50`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Icon className={`w-4 h-4 ${isSelected ? "text-indigo-400" : "text-gray-400"}`} />
                  <span className="text-xs font-semibold">{mode.title}</span>
                </div>
                <span className="text-[11px] leading-tight text-gray-400">{mode.desc}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
