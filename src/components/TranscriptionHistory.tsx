import { useState } from "react";
import { History, Trash2, Clock, Search, Mic, FileAudio, ChevronRight, FileText } from "lucide-react";
import { TranscriptionRecord } from "../types";
import { formatDuration } from "../utils/audioUtils";

interface Props {
  records: TranscriptionRecord[];
  activeId: string | null;
  onSelectRecord: (record: TranscriptionRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
}

export default function TranscriptionHistory({
  records,
  activeId,
  onSelectRecord,
  onDeleteRecord,
  onClearAll,
}: Props) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredRecords = records.filter(
    (rec) =>
      rec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.transcript.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col h-full space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
          <History className="w-4 h-4 text-indigo-400" />
          <span>Historial de Transcripciones</span>
          <span className="text-xs bg-white/10 text-indigo-300 px-2.5 py-0.5 rounded-full font-mono border border-white/10">
            {records.length}
          </span>
        </div>

        {records.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm("¿Seguro que deseas eliminar todo el historial?")) {
                onClearAll();
              }
            }}
            className="text-xs text-gray-400 hover:text-rose-400 transition-colors flex items-center gap-1 cursor-pointer"
            title="Borrar todo"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Vaciar</span>
          </button>
        )}
      </div>

      {/* Search filter */}
      {records.length > 0 && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar en el historial..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/15 text-white placeholder-gray-500 rounded-2xl pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-md"
          />
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[480px] pr-1">
        {filteredRecords.length === 0 ? (
          <div className="text-center py-8 text-gray-500 space-y-2">
            <FileText className="w-8 h-8 mx-auto opacity-40" />
            <p className="text-xs">
              {records.length === 0
                ? "Aún no tienes transcripciones guardadas."
                : "No se encontraron coincidencias."}
            </p>
          </div>
        ) : (
          filteredRecords.map((rec) => {
            const isActive = rec.id === activeId;
            return (
              <div
                key={rec.id}
                onClick={() => onSelectRecord(rec)}
                className={`group relative p-3.5 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                  isActive
                    ? "bg-indigo-600/20 border-indigo-400/80 text-white shadow-lg shadow-indigo-500/15"
                    : "bg-white/5 border-white/10 hover:border-white/20 text-gray-300 hover:bg-white/10"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {rec.sourceType === "microphone" ? (
                      <Mic className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    ) : (
                      <FileAudio className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    )}
                    <h4 className="text-xs font-semibold truncate text-white">
                      {rec.title}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRecord(rec.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-rose-400 rounded transition-opacity"
                    title="Eliminar transcripción"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-[11px] text-gray-400 line-clamp-2 mt-1.5 leading-snug">
                  {rec.transcript}
                </p>

                <div className="flex items-center justify-between text-[10px] text-gray-400 mt-2.5 font-mono">
                  <span>{new Date(rec.createdAt).toLocaleDateString()}</span>
                  <span>{formatDuration(rec.durationSeconds)}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
