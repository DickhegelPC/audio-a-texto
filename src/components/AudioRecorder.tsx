import { useState, useRef, useEffect } from "react";
import { Mic, Square, Play, Pause, RotateCcw, ArrowRight, Volume2, AlertCircle, Sparkles } from "lucide-react";
import AudioVisualizer from "./AudioVisualizer";
import { formatDuration } from "../utils/audioUtils";

interface Props {
  onAudioRecorded: (audioBlob: Blob, durationSeconds: number, livePreviewText?: string) => void;
  disabled?: boolean;
}

export default function AudioRecorder({ onAudioRecorded, disabled = false }: Props) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [liveInterimText, setLiveInterimText] = useState<string>("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechRecognitionRef = useRef<any>(null);

  // Initialize SpeechRecognition for optional live real-time preview dictation
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "es-ES";

        recognition.onresult = (event: any) => {
          let fullText = "";
          for (let i = 0; i < event.results.length; i++) {
            fullText += event.results[i][0].transcript;
          }
          setLiveInterimText(fullText);
        };

        recognition.onerror = (e: any) => {
          console.warn("Speech recognition notice:", e.error);
        };

        speechRecognitionRef.current = recognition;
      } catch (e) {
        console.warn("SpeechRecognition init error:", e);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    setPermissionError(null);
    setAudioBlob(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setLiveInterimText("");
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      // Determine supported mime type
      let mimeType = "audio/webm;codecs=opus";
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        if (MediaRecorder.isTypeSupported("audio/webm")) {
          mimeType = "audio/webm";
        } else if (MediaRecorder.isTypeSupported("audio/mp4")) {
          mimeType = "audio/mp4";
        } else if (MediaRecorder.isTypeSupported("audio/ogg")) {
          mimeType = "audio/ogg";
        } else {
          mimeType = "";
        }
      }

      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const mime = mediaRecorder.mimeType || "audio/webm";
        const finalBlob = new Blob(audioChunksRef.current, { type: mime });
        setAudioBlob(finalBlob);
        const url = URL.createObjectURL(finalBlob);
        setAudioUrl(url);

        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
      };

      mediaRecorder.start(250); // Slice every 250ms
      setIsRecording(true);
      setIsPaused(false);
      setRecordingTime(0);

      // Start timer
      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      // Start optional speech recognition preview
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.start();
        } catch (e) {
          // Ignore if already active
        }
      }
    } catch (err: any) {
      console.error("Microphone access error:", err);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setPermissionError("Permiso de micrófono denegado. Por favor, habilita el acceso en tu navegador.");
      } else {
        setPermissionError("No se pudo iniciar el micrófono: " + (err.message || "Error desconocido"));
      }
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording && !isPaused) {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (timerRef.current) clearInterval(timerRef.current);
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.stop();
        } catch (e) {}
      }
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && isRecording && isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.start();
        } catch (e) {}
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.stop();
        } catch (e) {}
      }
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setIsPaused(false);
    setRecordingTime(0);
    setAudioBlob(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setLiveInterimText("");
    if (timerRef.current) clearInterval(timerRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const togglePreviewPlay = () => {
    if (!previewAudioRef.current) return;
    if (isPlayingPreview) {
      previewAudioRef.current.pause();
      setIsPlayingPreview(false);
    } else {
      previewAudioRef.current.play();
      setIsPlayingPreview(true);
    }
  };

  const handleSendToTranscribe = () => {
    if (audioBlob) {
      onAudioRecorded(audioBlob, recordingTime, liveInterimText);
    }
  };

  return (
    <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Mic className="w-5 h-5 text-rose-400" />
            <span>Grabación de Voz en Vivo</span>
          </h3>
          <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
            Habla libremente y transforma tu voz a texto en tiempo real con IA.
          </p>
        </div>

        {/* Live Timer Pill */}
        <div className="flex items-center gap-3">
          {isRecording && (
            <div className="flex items-center gap-2 bg-rose-500/20 border border-rose-500/30 px-3 py-1.5 rounded-full backdrop-blur-md">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shadow-sm shadow-rose-500/50" />
              <span className="text-xs font-mono font-medium text-rose-300 uppercase tracking-wider">
                {isPaused ? "En Pausa" : "Grabando"}
              </span>
            </div>
          )}
          <div className="font-mono text-base sm:text-lg font-semibold bg-white/5 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/10 text-white shadow-inner">
            {formatDuration(recordingTime)}
          </div>
        </div>
      </div>

      {/* Permission or error alert */}
      {permissionError && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-start gap-3 text-rose-200 text-xs sm:text-sm backdrop-blur-md">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-rose-100">Acceso al micrófono</p>
            <p className="text-rose-200/90">{permissionError}</p>
          </div>
        </div>
      )}

      {/* Audio Visualizer Waveform */}
      <div className="space-y-2">
        <AudioVisualizer
          stream={streamRef.current}
          isRecording={isRecording}
          isPaused={isPaused}
        />
      </div>

      {/* Live dictation preview bubble while recording */}
      {isRecording && liveInterimText && (
        <div className="bg-white/5 border border-indigo-500/30 rounded-2xl p-4 text-xs sm:text-sm text-gray-200 space-y-1 backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-indigo-400 text-[11px] font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Escuchando en vivo:</span>
          </div>
          <p className="italic text-gray-100">{liveInterimText}</p>
        </div>
      )}

      {/* Control Buttons */}
      <div className="flex flex-col items-center justify-center gap-4 pt-2">
        {!isRecording && !audioBlob && (
          <div className="flex flex-col items-center gap-3">
            <div className="relative group">
              <div className="absolute inset-0 bg-rose-500/25 rounded-full blur-xl scale-125 group-hover:scale-135 transition-transform" />
              <button
                type="button"
                onClick={startRecording}
                disabled={disabled}
                className="relative w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-br from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white rounded-full flex items-center justify-center shadow-2xl shadow-rose-600/40 border-4 border-white/20 transition-all transform active:scale-95 disabled:opacity-50 cursor-pointer"
                title="Iniciar grabación"
              >
                <Mic className="w-8 h-8 sm:w-9 sm:h-9" />
              </button>
            </div>
            <p className="text-xs text-gray-300 font-medium tracking-wide">
              Toca para iniciar la grabación
            </p>
          </div>
        )}

        {isRecording && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {isPaused ? (
              <button
                type="button"
                onClick={resumeRecording}
                className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white font-medium rounded-2xl border border-white/15 backdrop-blur-md transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 text-emerald-400 fill-emerald-400" />
                <span>Reanudar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={pauseRecording}
                className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white font-medium rounded-2xl border border-white/15 backdrop-blur-md transition-all cursor-pointer"
              >
                <Pause className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>Pausar</span>
              </button>
            )}

            <button
              type="button"
              onClick={stopRecording}
              className="flex items-center gap-2 px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-medium rounded-2xl shadow-lg shadow-rose-600/30 border border-white/20 transition-all cursor-pointer"
            >
              <Square className="w-4 h-4 fill-white" />
              <span>Finalizar Grabación</span>
            </button>

            <button
              type="button"
              onClick={cancelRecording}
              className="flex items-center gap-1.5 px-4 py-2.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-2xl transition-all cursor-pointer text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Cancelar</span>
            </button>
          </div>
        )}

        {!isRecording && audioBlob && (
          <div className="w-full space-y-4">
            {/* Audio Preview Card */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
              <div className="flex items-center gap-3.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={togglePreviewPlay}
                  className="w-11 h-11 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white flex items-center justify-center shrink-0 transition-transform active:scale-95 shadow-md shadow-indigo-500/30 border border-white/20"
                >
                  {isPlayingPreview ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
                <div>
                  <p className="text-sm font-semibold text-white flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-indigo-400" />
                    Grabación lista para procesar
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Duración: {formatDuration(recordingTime)} • Tamaño: {(audioBlob.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>

              {audioUrl && (
                <audio
                  ref={previewAudioRef}
                  src={audioUrl}
                  onEnded={() => setIsPlayingPreview(false)}
                  className="hidden"
                />
              )}

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={disabled}
                  className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-gray-300 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Grabar de nuevo</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendToTranscribe}
                  disabled={disabled}
                  className="flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium text-white bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 rounded-xl shadow-lg shadow-indigo-500/30 border border-white/20 transition-all cursor-pointer"
                >
                  <span>Transcribir a Texto</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
