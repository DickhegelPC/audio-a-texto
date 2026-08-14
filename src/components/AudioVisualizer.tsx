import { useEffect, useRef } from "react";

interface AudioVisualizerProps {
  stream: MediaStream | null;
  isRecording: boolean;
  isPaused?: boolean;
}

export default function AudioVisualizer({
  stream,
  isRecording,
  isPaused = false,
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  useEffect(() => {
    if (!isRecording || !stream || isPaused) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      sourceRef.current = source;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const canvasCtx = canvas.getContext("2d");
      if (!canvasCtx) return;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        animationFrameRef.current = requestAnimationFrame(draw);
        analyser.getByteFrequencyData(dataArray);

        const width = canvas.width;
        const height = canvas.height;

        canvasCtx.clearRect(0, 0, width, height);

        const barWidth = (width / bufferLength) * 2.2;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * height * 0.85;
          const minHeight = 4;
          const finalHeight = Math.max(barHeight, minHeight);

          // Dynamic frosted gradient for audio bars
          const gradient = canvasCtx.createLinearGradient(0, height - finalHeight, 0, height);
          gradient.addColorStop(0, "#818cf8"); // Indigo-400
          gradient.addColorStop(0.5, "#a855f7"); // Purple-500
          gradient.addColorStop(1, "#6366f1"); // Indigo-500

          canvasCtx.fillStyle = gradient;
          
          // Draw rounded bar
          const y = height / 2 - finalHeight / 2;
          canvasCtx.beginPath();
          canvasCtx.roundRect(x, y, Math.max(barWidth - 2, 2), finalHeight, 4);
          canvasCtx.fill();

          x += barWidth + 1.5;
        }
      };

      draw();
    } catch (err) {
      console.error("Error setting up audio visualizer:", err);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, [isRecording, stream, isPaused]);

  return (
    <div className="w-full h-16 sm:h-20 bg-black/40 backdrop-blur-md rounded-2xl border border-white/10 flex items-center justify-center p-2 overflow-hidden shadow-inner">
      {isRecording ? (
        <canvas
          ref={canvasRef}
          width={400}
          height={80}
          className="w-full h-full object-contain"
        />
      ) : (
        <div className="flex items-center gap-1.5 opacity-60">
          {[12, 24, 40, 20, 32, 16, 28, 48, 24, 16, 36, 20, 12].map((h, i) => (
            <div
              key={i}
              className="w-1.5 bg-gradient-to-t from-indigo-500/40 to-purple-400/80 rounded-full"
              style={{ height: `${h * 0.5}px` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
