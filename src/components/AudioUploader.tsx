import { useState, useRef, DragEvent, ChangeEvent } from "react";
import { UploadCloud, FileAudio, Play, Pause, Trash2, ArrowRight, Music, AlertCircle } from "lucide-react";
import { formatDuration, formatFileSize, getAudioDuration } from "../utils/audioUtils";

interface Props {
  onAudioUploaded: (file: File, durationSeconds: number) => void;
  disabled?: boolean;
}

const SUPPORTED_FORMATS = [
  "audio/mp3",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/m4a",
  "audio/x-m4a",
  "audio/mp4",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
];

export default function AudioUploader({ onAudioUploaded, disabled = false }: Props) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const handleFile = async (file: File) => {
    setErrorMessage(null);

    // Validate size (limit to ~40MB to avoid base64 transport overflow)
    const MAX_SIZE = 40 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setErrorMessage("El archivo supera el tamaño máximo recomendado de 40 MB.");
      return;
    }

    // Validate audio mime or extension
    const isAudioType =
      file.type.startsWith("audio/") ||
      file.type.includes("ogg") ||
      file.name.match(/\.(mp3|wav|m4a|aac|ogg|webm|flac|wma)$/i);

    if (!isAudioType) {
      setErrorMessage("Formato no compatible. Por favor sube un archivo de audio (MP3, WAV, M4A, OGG, WEBM, FLAC).");
      return;
    }

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }

    const url = URL.createObjectURL(file);
    const audioDur = await getAudioDuration(file);

    setSelectedFile(file);
    setAudioUrl(url);
    setDuration(audioDur);
    setIsPlaying(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  };

  const clearFile = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setSelectedFile(null);
    setDuration(0);
    setIsPlaying(false);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const togglePlay = () => {
    if (!audioPlayerRef.current) return;
    if (isPlaying) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    } else {
      audioPlayerRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleTranscribe = () => {
    if (selectedFile) {
      onAudioUploaded(selectedFile, duration);
    }
  };

  return (
    <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5">
      {/* Header */}
      <div className="border-b border-white/10 pb-4">
        <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-indigo-400" />
          <span>Subir Archivo de Audio</span>
        </h3>
        <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
          Sube grabaciones de reuniones, entrevistas, notas de voz o podcasts en cualquier formato.
        </p>
      </div>

      {/* Error alert */}
      {errorMessage && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-start gap-3 text-rose-200 text-xs sm:text-sm backdrop-blur-md">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Upload Dropzone */}
      {!selectedFile ? (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => !disabled && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-3xl p-8 sm:p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all backdrop-blur-md ${
            isDragging
              ? "border-indigo-400 bg-indigo-500/15 scale-[0.99] shadow-lg shadow-indigo-500/20"
              : "border-white/20 hover:border-indigo-400/60 bg-white/5 hover:bg-white/10"
          } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm,.flac,.wma"
            onChange={handleInputChange}
            className="hidden"
            disabled={disabled}
          />

          <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4 shadow-lg shadow-indigo-500/20">
            <FileAudio className="w-8 h-8" />
          </div>

          <p className="text-sm sm:text-base font-semibold text-white mb-1.5">
            Arrastra y suelta tu archivo de audio aquí, o <span className="text-indigo-400 underline decoration-indigo-400/60 underline-offset-4">haz clic para examinar</span>
          </p>
          <p className="text-xs text-gray-400 max-w-md">
            MP3, WAV, M4A, AAC, OGG, WEBM, FLAC (Hasta 40 MB)
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
            {["MP3", "WAV", "M4A", "OGG", "WEBM", "FLAC"].map((fmt) => (
              <span
                key={fmt}
                className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-white/5 text-gray-300 border border-white/10"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>
      ) : (
        /* Selected Audio Preview Card */
        <div className="space-y-4">
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={togglePlay}
                className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white flex items-center justify-center shrink-0 transition-transform active:scale-95 shadow-md shadow-indigo-500/25 border border-white/20"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Music className="w-4 h-4 text-indigo-400 shrink-0" />
                  <p className="text-sm font-semibold text-white truncate">{selectedFile.name}</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-400 mt-1 font-mono">
                  <span>{formatFileSize(selectedFile.size)}</span>
                  <span>•</span>
                  <span>{formatDuration(duration)}</span>
                  <span>•</span>
                  <span className="uppercase text-indigo-300 font-sans text-[11px] font-medium bg-indigo-500/15 px-2 py-0.5 rounded-md border border-indigo-500/20">
                    {selectedFile.type.split("/")[1] || "audio"}
                  </span>
                </div>
              </div>
            </div>

            {audioUrl && (
              <audio
                ref={audioPlayerRef}
                src={audioUrl}
                onEnded={() => setIsPlaying(false)}
                className="hidden"
              />
            )}

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
              <button
                type="button"
                onClick={clearFile}
                disabled={disabled}
                className="p-2.5 text-gray-400 hover:text-rose-400 hover:bg-white/10 rounded-xl transition-all cursor-pointer"
                title="Eliminar archivo seleccionado"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleTranscribe}
                disabled={disabled}
                className="flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium text-white bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 rounded-xl shadow-lg shadow-indigo-500/30 border border-white/20 transition-all cursor-pointer"
              >
                <span>Transcribir Audio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
