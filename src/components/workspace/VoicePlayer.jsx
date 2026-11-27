import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Headphones, Play, Pause, Square, SkipBack, SkipForward } from "lucide-react";

const synth = typeof window !== "undefined" ? window.speechSynthesis : null;

// Browsers cut off long utterances (Chrome stops after ~15s), so speak
// one short sentence-group at a time.
function chunkText(text, max = 220) {
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]*/g) || [text];
  const out = [];
  let cur = "";
  for (const s of sentences) {
    if ((cur + s).length > max && cur) {
      out.push(cur.trim());
      cur = s;
    } else {
      cur += s;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function pickVoice(voices) {
  return (
    voices.find((v) => /en[-_]IN/i.test(v.lang)) ||
    voices.find((v) => /india/i.test(v.name)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    null
  );
}

/**
 * segments: [{ label, text }]  — each is read aloud in turn.
 */
export default function VoicePlayer({ title, subtitle, segments }) {
  const supported = Boolean(synth);
  const [playing, setPlaying] = useState(false);
  const [segIndex, setSegIndex] = useState(0);
  const [rate, setRate] = useState(0.95);
  const [voiceName, setVoiceName] = useState("");

  const queue = useMemo(
    () =>
      segments.flatMap((seg, segIdx) =>
        chunkText(seg.text).map((text) => ({ segIdx, text }))
      ),
    [segments]
  );

  // refs let the speech callbacks always see the latest values
  const itemRef = useRef(0);
  const playingRef = useRef(false);
  const rateRef = useRef(rate);
  const queueRef = useRef(queue);
  useEffect(() => {
    rateRef.current = rate;
    queueRef.current = queue;
  }, [rate, queue]);

  useEffect(() => {
    if (!supported) return;
    const update = () => {
      const v = pickVoice(synth.getVoices());
      setVoiceName(v ? `${v.name} (${v.lang})` : "");
    };
    update();
    synth.addEventListener?.("voiceschanged", update);
    return () => synth.removeEventListener?.("voiceschanged", update);
  }, [supported]);

  const stop = useCallback(() => {
    playingRef.current = false;
    synth?.cancel();
    setPlaying(false);
  }, []);

  // stop speaking when leaving the page/tab
  useEffect(() => () => synth?.cancel(), []);

  // The speech callbacks need to call themselves for the next chunk, so
  // the function lives in a ref that is assigned once.
  const speakRef = useRef(null);
  useEffect(() => {
    speakRef.current = (i) => {
      const q = queueRef.current;
      if (!playingRef.current || i >= q.length) {
        playingRef.current = false;
        setPlaying(false);
        if (i >= q.length) {
          itemRef.current = 0;
          setSegIndex(0);
        }
        return;
      }
      itemRef.current = i;
      setSegIndex(q[i].segIdx);

      const u = new SpeechSynthesisUtterance(q[i].text);
      const voice = pickVoice(synth.getVoices());
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else {
        u.lang = "en-IN";
      }
      u.rate = rateRef.current;
      u.onend = () => speakRef.current(i + 1);
      u.onerror = (e) => {
        if (e.error === "canceled" || e.error === "interrupted") return;
        playingRef.current = false;
        setPlaying(false);
      };
      synth.speak(u);
    };
  }, []);

  const startAt = useCallback(
    (i) => {
      if (!supported || queueRef.current.length === 0) return;
      synth.cancel();
      playingRef.current = true;
      setPlaying(true);
      speakRef.current(i);
    },
    [supported]
  );

  const jumpToSegment = (target) => {
    const t = Math.min(Math.max(target, 0), segments.length - 1);
    const i = queue.findIndex((q) => q.segIdx === t);
    setSegIndex(t);
    if (playing) startAt(i === -1 ? 0 : i);
    else itemRef.current = i === -1 ? 0 : i;
  };

  const toggle = () => {
    if (playing) {
      stop();
    } else {
      startAt(itemRef.current);
    }
  };

  if (!supported) {
    return (
      <div className="sn-voice-card">
        <p className="sn-muted">
          Your browser does not support speech synthesis. Try Chrome, Edge or Safari.
        </p>
      </div>
    );
  }

  if (segments.length === 0) {
    return (
      <div className="sn-voice-card">
        <p className="sn-muted">Nothing to read yet.</p>
      </div>
    );
  }

  return (
    <div className="sn-voice-card">
      <div className="voice-badge">
        <Headphones size={15} /> VOICE REVISION
      </div>
      <h3>{title}</h3>
      {subtitle && <p className="sn-muted">{subtitle}</p>}

      <div className="sn-voice-controls">
        <button className="sn-icon-btn" onClick={() => jumpToSegment(segIndex - 1)} aria-label="Previous section">
          <SkipBack size={16} />
        </button>
        <button className="main-play-btn" onClick={toggle}>
          {playing ? <Pause size={20} /> : <Play size={20} />}
          <span>{playing ? "Pause" : "Listen"}</span>
        </button>
        <button className="sn-icon-btn" onClick={stop} aria-label="Stop">
          <Square size={16} />
        </button>
        <button className="sn-icon-btn" onClick={() => jumpToSegment(segIndex + 1)} aria-label="Next section">
          <SkipForward size={16} />
        </button>

        <label className="sn-rate">
          Speed
          <select
            value={rate}
            onChange={(e) => {
              setRate(Number(e.target.value));
              if (playing) setTimeout(() => startAt(itemRef.current), 0);
            }}
          >
            <option value={0.8}>0.8×</option>
            <option value={0.95}>1×</option>
            <option value={1.15}>1.2×</option>
            <option value={1.35}>1.4×</option>
          </select>
        </label>
      </div>

      <ol className="sn-voice-segments">
        {segments.map((seg, i) => (
          <li key={i} className={i === segIndex ? "active" : ""}>
            <button onClick={() => jumpToSegment(i)}>{seg.label}</button>
          </li>
        ))}
      </ol>

      <p className="sn-muted sn-voice-meta">
        {voiceName ? `Voice: ${voiceName}` : "Using your browser's default voice."}
      </p>
    </div>
  );
}
