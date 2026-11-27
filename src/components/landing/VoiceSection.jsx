import { useState, useEffect } from "react";
import {
  Headphones,
  Play,
  Pause,
  Volume2,
  Sparkles,
  SkipBack,
  SkipForward,
} from "lucide-react";

function VoiceSection() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [seconds, setSeconds] = useState(272); // 04:32 initial

  useEffect(() => {
    let interval = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setSeconds((prev) => (prev >= 497 ? 0 : prev + 1));
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  const formatTime = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  return (
    <section className="voice-section" id="voice-study">
      <div className="voice-container">

        <div className="voice-content">
          <div className="voice-badge">
            <Headphones size={15} />
            AI VOICE STUDY
          </div>

          <h2>
            Your study material,
            <span> now you can listen.</span>
          </h2>

          <p>
            ScholarsNote turns your chapter summaries into natural voice
            study material. Listen, pause, continue and revise without
            staring at a screen.
          </p>

          <div className="voice-points">
            <div className="voice-point">
              <div className="voice-point-icon">
                <Sparkles size={16} />
              </div>

              <div>
                <strong>Indian English voice</strong>
                <span>
                  A familiar voice experience designed for Indian students.
                </span>
              </div>
            </div>

            <div className="voice-point">
              <div className="voice-point-icon">
                <Headphones size={16} />
              </div>

              <div>
                <strong>Chapter-based audio</strong>
                <span>
                  Listen to the topic you need instead of generating one
                  massive audio file.
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="voice-player-wrapper">
          <div className="voice-orbit orbit-one"></div>
          <div className="voice-orbit orbit-two"></div>

          <div className="voice-player">
            <div className="player-top">
              <div>
                <span className="player-label">NOW PLAYING</span>
                <h3>Process Management</h3>
                <p>Chapter 04 · Page 12</p>
              </div>

              <div className={`player-ai-icon ${isPlaying ? "active-glow" : ""}`}>
                <Sparkles size={18} />
              </div>
            </div>

            <div className={`waveform ${isPlaying ? "playing" : ""}`}>
              {Array.from({ length: 21 }).map((_, i) => (
                <span key={i} style={{ animationDelay: `${(i % 5) * 0.15}s` }}></span>
              ))}
            </div>

            <div className="player-time">
              <span>{formatTime(seconds)}</span>
              <span>08:17</span>
            </div>

            <div className="player-progress">
              <div style={{ width: `${(seconds / 497) * 100}%` }}></div>
            </div>

            <div className="player-controls">
              <button onClick={() => setSeconds(Math.max(0, seconds - 10))} title="Rewind 10s">
                <SkipBack size={17} />
              </button>

              <button className="main-play" onClick={togglePlay} title={isPlaying ? "Pause" : "Play preview"}>
                {isPlaying ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
              </button>

              <button onClick={() => setSeconds(Math.min(497, seconds + 10))} title="Forward 10s">
                <SkipForward size={17} />
              </button>

              <button className="volume-button">
                <Volume2 size={17} />
              </button>
            </div>

            <div className="player-language">
              <span className={`language-dot ${isPlaying ? "pulse-dot" : ""}`}></span>
              Indian English
              <span className="language-separator">•</span>
              {isPlaying ? "Playing AI Audio" : "AI Generated"}
            </div>
          </div>

          <div className="floating-voice-card">
            <div className={`floating-wave ${isPlaying ? "active-wave" : ""}`}>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>

            <div>
              <strong>Voice revision ready</strong>
              <span>Continue from Page 12</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

export default VoiceSection;