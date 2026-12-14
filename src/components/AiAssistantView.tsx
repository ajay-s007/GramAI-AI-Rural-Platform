import { FormEvent, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { useGram } from "../context/GramContext";
import { SAMPLE_AI_PROMPTS } from "../data/verifiedData";
import { AppSection, ChatMessage, GroundingSource } from "../types";
import { MarkdownLite } from "./MarkdownLite";

interface AiAssistantViewProps {
  initialPrompt?: string;
  initialTopic?: AppSection;
  onConsumeInitialPrompt: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const STORAGE_KEY = "gramai_chat_history_v2";
const REQUEST_TIMEOUT_MS = 25000;

const TOPICS: AppSection[] = [
  "chat",
  "agriculture",
  "schemes",
  "education",
  "services",
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function AiAssistantView({
  initialPrompt,
  initialTopic,
  onConsumeInitialPrompt,
}: AiAssistantViewProps) {
  const {
    currentState,
    currentLanguage,
    languageCode,
    tr,
    trDynamic,
    isOnline,
    offlineLiteMode,
    saveOfflineItem,
    isSaved,
  } = useGram();

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return [];
  });

  const [input, setInput] = useState("");
  const [topic, setTopic] = useState<AppSection>(initialTopic ?? "chat");
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);

  // Voice states (Web Speech API + MediaRecorder Gemini Transcription fallback)
  const [listening, setListening] = useState(false);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastSubmittedPromptRef = useRef<string>("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // Ignore
    }
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      audioPlayerRef.current?.pause();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const getTopicLabel = (sec: AppSection): string => {
    if (sec === "chat") return tr("allFilter");
    if (sec === "agriculture") return tr("navAgriculture");
    if (sec === "schemes") return tr("navSchemes");
    if (sec === "education") return tr("navEducation");
    return tr("navServices");
  };

  const fetchChatWithRetry = async (payload: {
    message: string;
    history: Array<{ role: "user" | "assistant"; text: string }>;
    language: string;
    languageName: string;
    stateName: string;
    topic?: string;
  }): Promise<{
    reply: string;
    grounded: boolean;
    sources: GroundingSource[];
    officialPortals: GroundingSource[];
  }> => {
    const maxAttempts = 2;
    let lastErrMsg = tr("offlineBrowserNotice");

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (!navigator.onLine || offlineLiteMode) {
        throw new Error(tr("offlineBrowserNotice"));
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      const timeoutId = window.setTimeout(
        () => controller.abort("timeout"),
        REQUEST_TIMEOUT_MS
      );

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        window.clearTimeout(timeoutId);

        const data = await res.json().catch(() => ({}));
        if (res.ok && typeof data?.reply === "string" && data.reply.trim()) {
          return {
            reply: data.reply,
            grounded: Boolean(data.grounded),
            sources: Array.isArray(data.sources) ? data.sources : [],
            officialPortals: Array.isArray(data.officialPortals)
              ? data.officialPortals
              : [],
          };
        }

        const retryable =
          Boolean(data?.retryable) || res.status === 429 || res.status >= 500;
        lastErrMsg =
          typeof data?.error === "string" && data.error.trim()
            ? data.error
            : "Unable to reach the AI service right now.";

        if (!retryable || attempt === maxAttempts) {
          throw new Error(lastErrMsg);
        }
      } catch (err: any) {
        window.clearTimeout(timeoutId);
        if (err?.name === "AbortError") {
          const isTimeout = controller.signal.reason === "timeout";
          if (!isTimeout) throw err;
          lastErrMsg = "Request timed out. Please try again.";
        } else if (err instanceof Error && err.message === lastErrMsg) {
          throw err;
        } else {
          lastErrMsg = !navigator.onLine
            ? tr("offlineBrowserNotice")
            : "Network connection error. Please check your internet and retry.";
        }

        if (attempt === maxAttempts) {
          throw new Error(lastErrMsg);
        }
      }

      setRetrying(true);
      await sleep(1000 * Math.pow(2, attempt - 1));
    }

    throw new Error(lastErrMsg);
  };

  const sendMessage = async (promptText: string, overrideTopic?: AppSection) => {
    const trimmed = promptText.trim();
    if (!trimmed || inFlightRef.current || loading) return;

    if (!isOnline || offlineLiteMode) {
      setVoiceNotice(tr("offlineBrowserNotice"));
      return;
    }

    inFlightRef.current = true;
    const activeTopic = overrideTopic ?? topic;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const historyPayload = messages
      .filter((m) => !m.error)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setVoiceNotice(null);
    setRetrying(false);
    setLoading(true);

    try {
      const data = await fetchChatWithRetry({
        message: trimmed,
        history: historyPayload,
        language: languageCode,
        languageName: `${currentLanguage.englishName} (${currentLanguage.nativeName})`,
        stateName: currentState.name,
        topic: activeTopic === "chat" ? undefined : activeTopic,
        ...(currentState.code ? { stateCode: currentState.code } : {}),
      } as any);

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply,
          grounded: data.grounded,
          sources: data.sources,
          officialPortals: data.officialPortals,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      const errText =
        err instanceof Error && err.message
          ? err.message
          : "Unable to reach GramAI right now.";

      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: errText,
          error: true,
          retryPrompt: trimmed,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } finally {
      inFlightRef.current = false;
      abortControllerRef.current = null;
      setRetrying(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (
      initialPrompt &&
      initialPrompt.trim() &&
      initialPrompt !== lastSubmittedPromptRef.current
    ) {
      lastSubmittedPromptRef.current = initialPrompt;
      if (initialTopic) setTopic(initialTopic);
      onConsumeInitialPrompt();
      void sendMessage(initialPrompt, initialTopic);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt, initialTopic]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  // Mode 1: Real-time Browser Speech Recognition in active state/regional language
  const toggleVoiceInput = () => {
    setVoiceNotice(null);

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setVoiceNotice(tr("chatVoiceUnsupported"));
      return;
    }

    try {
      const recognition: SpeechRecognitionInstance =
        new SpeechRecognitionCtor();
      recognition.lang = currentLanguage.speechLocale || "en-IN";
      recognition.continuous = false;
      recognition.interimResults = true;

      const baseText = input.trim();

      recognition.onresult = (event) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        const combined = baseText
          ? `${baseText} ${transcript.trim()}`
          : transcript.trim();
        setInput(combined);
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          setVoiceNotice(tr("chatVoiceMicDenied"));
        } else if (event.error !== "aborted") {
          setVoiceNotice(tr("chatVoiceUnsupported"));
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setVoiceNotice(tr("chatVoiceUnsupported"));
    }
  };

  // Mode 2: Universal Audio Record & Gemini Transcribe fallback (supports all 22 Indian languages)
  const toggleAudioRecording = async () => {
    setVoiceNotice(null);

    if (recordingAudio && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingAudio(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceNotice(tr("chatVoiceUnsupported"));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size < 500) return;

        setTranscribing(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const resStr = String(reader.result || "");
              resolve(resStr.split(",")[1] || "");
            };
            reader.onerror = () => reject(new Error("Read error"));
            reader.readAsDataURL(blob);
          });

          const res = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType: blob.type || "audio/webm",
              languageName: `${currentLanguage.englishName} (${currentLanguage.nativeName})`,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.transcript) {
            setVoiceNotice(
              typeof data?.error === "string"
                ? data.error
                : "Could not transcribe recorded audio."
            );
            return;
          }
          setInput((prev) =>
            prev.trim() ? `${prev.trim()} ${data.transcript}` : data.transcript
          );
        } catch {
          setVoiceNotice("Network error during audio transcription.");
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordingAudio(true);
      recorder.start();
    } catch {
      setRecordingAudio(false);
      setVoiceNotice(tr("chatVoiceMicDenied"));
    }
  };

  // Voice Output: Gemini TTS (regional languages) with Web SpeechSynthesis fallback
  const handleReadAloud = async (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      audioPlayerRef.current?.pause();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setSpeakingId(null);
      return;
    }

    audioPlayerRef.current?.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setSpeakingId(msg.id);

    if (isOnline && !offlineLiteMode) {
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: msg.text,
            languageName: `${currentLanguage.englishName} (${currentLanguage.nativeName})`,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.audioBase64) {
          const audio = new Audio(
            `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`
          );
          audioPlayerRef.current = audio;
          audio.onended = () => setSpeakingId(null);
          audio.onerror = () => setSpeakingId(null);
          await audio.play();
          return;
        }
      } catch {
        // Fall through to browser speechSynthesis
      }
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const cleanText = msg.text
        .replace(/\*\*/g, "")
        .replace(/https?:\/\/[^\s)]+/g, "")
        .replace(/[#*`]/g, "");
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = currentLanguage.speechLocale || "en-IN";
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      window.speechSynthesis.speak(utterance);
    } else {
      setSpeakingId(null);
    }
  };

  const handleClearChat = () => {
    if (inFlightRef.current) {
      abortControllerRef.current?.abort();
      inFlightRef.current = false;
      setLoading(false);
      setRetrying(false);
    }
    audioPlayerRef.current?.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    setMessages([]);
    lastSubmittedPromptRef.current = "";
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2ECE5]">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111C15]">
            {tr("chatTitle")}
          </h2>
          <p className="mt-1 text-sm text-[#425B4B]">
            {tr("chatSubtitle")} ({currentState.name} · {currentLanguage.nativeName})
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleClearChat}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#D4E2D8] bg-white hover:bg-[#F1F7F3] text-xs font-semibold text-[#2E4637] inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{tr("chatClear")}</span>
          </button>
        )}
      </div>

      {/* Topic Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-xs font-medium text-[#4A6353] whitespace-nowrap shrink-0 mr-1">
          {tr("chatTopicFocus")}:
        </span>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF4F0] border border-[#DCE8E0]">
          {TOPICS.map((item) => {
            const active = topic === item;
            return (
              <button
                key={item}
                type="button"
                disabled={loading}
                onClick={() => setTopic(item)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                  active
                    ? "bg-white text-[#15803D] shadow-xs"
                    : "text-[#425B4B] hover:text-[#111C15]"
                }`}
              >
                {getTopicLabel(item)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat Container */}
      <div className="rounded-2xl border border-[#DCE8E0] bg-white flex flex-col min-h-[420px] lg:min-h-[500px]">
        <div className="flex-1 p-4 sm:p-6 space-y-5 overflow-y-auto max-h-[60vh]">
          {messages.length === 0 ? (
            <div className="py-6 sm:py-10 max-w-2xl mx-auto text-center">
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#111C15]">
                {tr("chatWelcomeTitle")}
              </h3>
              <p className="mt-2 text-sm text-[#425B4B] leading-relaxed">
                {tr("chatWelcomeBody")}
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                {SAMPLE_AI_PROMPTS.map((sample, idx) => {
                  const label = trDynamic(
                    `sample.${idx}.label`,
                    sample.label.en,
                    sample.label.ta
                  );
                  const prompt = trDynamic(
                    `sample.${idx}.prompt`,
                    sample.prompt.en,
                    sample.prompt.ta
                  );
                  return (
                    <button
                      key={sample.topic}
                      type="button"
                      disabled={loading}
                      onClick={() => void sendMessage(prompt, sample.topic)}
                      className="p-4 rounded-xl border border-[#DCE8E0] bg-[#FAFDFB] hover:border-[#15803D] hover:bg-[#F2F9F4] disabled:opacity-60 transition-colors flex flex-col gap-1.5 cursor-pointer"
                    >
                      <span className="text-xs font-semibold text-[#15803D]">
                        {label}
                      </span>
                      <span className="text-xs sm:text-sm text-[#24382B] leading-snug">
                        {prompt}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const searchLinks = msg.sources ?? [];
              const portalLinks = msg.officialPortals ?? [];
              const hasSearchLinks = searchLinks.length > 0;
              const hasPortalLinks = portalLinks.length > 0;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 ${
                      msg.role === "user"
                        ? "bg-[#15803D] text-white"
                        : msg.error
                          ? "bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]"
                          : "bg-[#F5F9F6] border border-[#DFEAE2] text-[#111C15]"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap">
                        {msg.text}
                      </p>
                    ) : msg.error ? (
                      <div className="space-y-3">
                        <div className="flex items-start gap-2.5">
                          <AlertCircle
                            className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <p className="text-sm leading-relaxed">{msg.text}</p>
                        </div>
                        {msg.retryPrompt && (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => void sendMessage(msg.retryPrompt!)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-[#FCA5A5] text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{tr("chatRetry")}</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <MarkdownLite content={msg.text} />

                        {hasSearchLinks && (
                          <div className="pt-3 border-t border-[#DCE8E0]">
                            <p className="text-xs font-semibold text-[#14532D] mb-2">
                              {tr("chatVerifiedSources")}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {searchLinks.slice(0, 6).map((source) => (
                                <a
                                  key={source.uri}
                                  href={source.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#D4E2D8] hover:border-[#15803D] text-xs font-medium text-[#15803D] max-w-full transition-colors"
                                >
                                  <span className="truncate max-w-[210px] sm:max-w-[280px]">
                                    {source.title}
                                  </span>
                                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {hasPortalLinks && (
                          <div className="pt-3 border-t border-[#DCE8E0]">
                            <p className="text-xs font-semibold text-[#14532D] mb-2">
                              {tr("chatOfficialPortals")}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {portalLinks.map((portal) => (
                                <a
                                  key={portal.uri}
                                  href={portal.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#D4E2D8] hover:border-[#15803D] text-xs font-medium text-[#15803D] max-w-full transition-colors"
                                >
                                  <span className="truncate max-w-[210px] sm:max-w-[280px]">
                                    {portal.title}
                                  </span>
                                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {!hasSearchLinks && !hasPortalLinks && (
                          <p className="pt-2 border-t border-[#DCE8E0] text-xs text-[#4A6353]">
                            {tr("chatVerifyNote")}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Message Footer: Timestamp + Read Aloud + Save Offline */}
                  <div className="mt-1.5 px-1 flex flex-wrap items-center gap-3 text-[11px] text-[#526B5B] tabular-nums">
                    <span>{msg.timestamp}</span>
                    {msg.role === "assistant" && !msg.error && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleReadAloud(msg)}
                          className="inline-flex items-center gap-1 text-[#15803D] hover:underline font-medium cursor-pointer py-1"
                        >
                          {speakingId === msg.id ? (
                            <>
                              <Square className="w-3 h-3" aria-hidden="true" />
                              <span>{tr("chatStopSpeaking")}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{tr("chatReadAloud")}</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            saveOfflineItem({
                              id: `note-${msg.id}`,
                              type: "ai-note",
                              title: `GramAI Note (${currentLanguage.nativeName})`,
                              subtitle: `${currentState.name} · ${msg.timestamp}`,
                              body: msg.text,
                              url:
                                msg.sources?.[0]?.uri ||
                                msg.officialPortals?.[0]?.uri,
                            })
                          }
                          className="inline-flex items-center gap-1 text-[#2E4637] hover:text-[#15803D] font-medium cursor-pointer py-1"
                        >
                          {isSaved(`note-${msg.id}`) ? (
                            <>
                              <BookmarkCheck className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                              <span>{tr("savedOffline")}</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{tr("saveOffline")}</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex items-start">
              <div className="rounded-2xl px-4 py-3.5 bg-[#F5F9F6] border border-[#DFEAE2] text-sm text-[#2E4637]">
                {retrying ? tr("chatRetrying") : tr("chatSending")}
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Voice Status / Error Banner */}
        {(listening || recordingAudio || transcribing || voiceNotice) && (
          <div
            role="status"
            className={`mx-4 mb-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2 ${
              listening || recordingAudio || transcribing
                ? "bg-[#ECF7F0] border border-[#BBDEC7] text-[#14532D]"
                : "bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E]"
            }`}
          >
            {listening || recordingAudio || transcribing ? (
              <Mic className="w-4 h-4 shrink-0 text-[#15803D]" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {listening
                ? `${tr("chatListening")} (${currentLanguage.nativeName})`
                : recordingAudio
                  ? `${tr("chatStopRecording")} (${currentLanguage.nativeName})`
                  : transcribing
                    ? tr("chatTranscribing")
                    : voiceNotice}
            </span>
          </div>
        )}

        {/* Composer Form */}
        <form
          onSubmit={handleSubmit}
          className="p-3 sm:p-4 border-t border-[#E2ECE5] bg-[#FAFDFB] rounded-b-2xl flex items-end gap-2 sm:gap-2.5"
        >
          <button
            type="button"
            disabled={loading || recordingAudio || transcribing}
            onClick={toggleVoiceInput}
            aria-label={listening ? tr("chatVoiceStop") : tr("chatVoiceStart")}
            title={`${tr("chatVoiceStart")} (${currentLanguage.speechLocale})`}
            className={`min-h-[46px] min-w-[46px] rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-60 ${
              listening
                ? "bg-[#DC2626] border-[#DC2626] text-white"
                : "bg-white border-[#CBDCD1] text-[#15803D] hover:bg-[#EFF6F1]"
            }`}
          >
            {listening ? (
              <MicOff className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Mic className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            disabled={loading || listening || transcribing}
            onClick={() => void toggleAudioRecording()}
            aria-label={
              recordingAudio
                ? tr("chatStopRecording")
                : tr("chatRecordFallback")
            }
            title={tr("chatRecordFallback")}
            className={`min-h-[46px] min-w-[46px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer disabled:opacity-60 text-xs font-semibold ${
              recordingAudio
                ? "bg-[#DC2626] border-[#DC2626] text-white"
                : "bg-white border-[#CBDCD1] text-[#2E4637] hover:bg-[#EFF6F1]"
            }`}
          >
            <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">
              {recordingAudio ? tr("chatStopRecording") : "Audio"}
            </span>
          </button>

          <label htmlFor="gramai-chat-input" className="sr-only">
            {tr("chatPlaceholder")}
          </label>
          <textarea
            id="gramai-chat-input"
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder={tr("chatPlaceholder")}
            className="flex-1 min-h-[46px] max-h-32 px-3.5 py-2.5 rounded-xl bg-white border border-[#CBDCD1] focus:border-[#15803D] focus:outline-none text-sm sm:text-[15px] text-[#111C15] placeholder:text-[#6B8273] resize-none"
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="min-h-[46px] px-4 sm:px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:bg-[#9CC3AA] disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{tr("chatSend")}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
