import { useState, useRef, useEffect, useCallback } from "react";
import axios from "axios";
import {
    FaMicrophone,
    FaMicrophoneSlash,
    FaVolumeUp,
    FaVolumeMute,
    FaRedo,
    FaArrowRight,
    FaCheckCircle,
} from "react-icons/fa";
import { Bot } from "lucide-react";
import Timer from "../components/Timer";
import API_URL from "../config/api";

function pickVoice(voices, gender) {
    if (!voices || voices.length === 0) return null;
    const enVoices = voices.filter((v) => v.lang?.toLowerCase().startsWith("en"));
    const pool = enVoices.length ? enVoices : voices;

    const femaleHints = ["female", "samantha", "zira", "victoria", "karen", "google us english", "aria", "jenny"];
    const maleHints = ["male", "david", "mark", "daniel", "alex", "ryan", "guy"];
    const hints = gender === "Male" ? maleHints : femaleHints;

    const matched = pool.find((v) =>
        hints.some((hint) => v.name.toLowerCase().includes(hint))
    );
    return matched || pool[0];
}

const Startinterview = ({ interviewData, onFinish, onExit }) => {
    const { interviewId, questions = [], userName = "Candidate", role, mode } = interviewData;

    const [isIntroPhase, setIsIntroPhase] = useState(true);
    const [isMicOn, setIsMicOn] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isAIPlaying, setIsAIPlaying] = useState(false);
    const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
    const [voiceGender, setVoiceGender] = useState("Female");
    const [voices, setVoices] = useState([]);

    const [currentIndex, setCurrentIndex] = useState(0);
    const [answer, setAnswer] = useState("");
    const [interimText, setInterimText] = useState("");
    const [feedbackData, setFeedbackData] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isFinishing, setIsFinishing] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60);
    const [subtitle, setSubtitle] = useState("");
    const speechSupported =
        typeof window !== "undefined" &&
        Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

    const recognitionRef = useRef(null);
    const isMountedRef = useRef(true);
    const autoSubmittedRef = useRef(false);
    const shouldListenRef = useRef(false);
    const answerRef = useRef("");
    const interimTextRef = useRef("");
    const speakIdRef = useRef(0);
    const isVoiceEnabledRef = useRef(true);
    const selectedVoiceRef = useRef(null);

    const currentQuestion = questions[currentIndex];

    useEffect(() => {
        answerRef.current = answer;
    }, [answer]);

    useEffect(() => {
        interimTextRef.current = interimText;
    }, [interimText]);

    useEffect(() => {
        isVoiceEnabledRef.current = isVoiceEnabled;
    }, [isVoiceEnabled]);

    useEffect(() => {
        selectedVoiceRef.current = pickVoice(voices, voiceGender);
    }, [voices, voiceGender]);

    // Track mount/unmount & clean up speech APIs
    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            shouldListenRef.current = false;
            if (window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.stop();
                } catch {
                    // ignore
                }
            }
        };
    }, []);

    // Load browser TTS voices without blocking the interview if none arrive
    useEffect(() => {
        if (!window.speechSynthesis) return;

        const loadVoices = () => {
            const available = window.speechSynthesis.getVoices();
            if (available.length > 0 && isMountedRef.current) {
                setVoices(available);
            }
        };

        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;

        return () => {
            window.speechSynthesis.onvoiceschanged = null;
        };
    }, []);

    const speakText = useCallback((text) => {
        return new Promise((resolve) => {
            if (!isMountedRef.current || !text) {
                resolve();
                return;
            }

            const mySpeakId = ++speakIdRef.current;

            if (!window.speechSynthesis || !isVoiceEnabledRef.current) {
                setSubtitle(text);
                setTimeout(() => {
                    if (isMountedRef.current && speakIdRef.current === mySpeakId) {
                        setSubtitle("");
                    }
                    resolve();
                }, 900);
                return;
            }

            window.speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(text);
            if (selectedVoiceRef.current) {
                utterance.voice = selectedVoiceRef.current;
            }
            utterance.rate = 1.05;
            utterance.pitch = 1.02;

            let settled = false;
            const finish = () => {
                if (settled) return;
                settled = true;
                if (isMountedRef.current && speakIdRef.current === mySpeakId) {
                    setIsAIPlaying(false);
                    setTimeout(() => {
                        if (isMountedRef.current && speakIdRef.current === mySpeakId) {
                            setSubtitle("");
                        }
                    }, 300);
                }
                resolve();
            };

            // Fallback timeout in case browser TTS hangs without firing onend
            const fallbackTimer = setTimeout(finish, Math.max(4000, text.length * 110));

            utterance.onstart = () => {
                if (isMountedRef.current && speakIdRef.current === mySpeakId) {
                    setIsAIPlaying(true);
                }
            };
            utterance.onend = () => {
                clearTimeout(fallbackTimer);
                finish();
            };
            utterance.onerror = () => {
                clearTimeout(fallbackTimer);
                finish();
            };

            setSubtitle(text);
            setIsAIPlaying(true);
            window.speechSynthesis.speak(utterance);
        });
    }, []);

    // Speak intro once, or speak each question when currentIndex changes
    useEffect(() => {
        let cancelled = false;

        const runPrompt = async () => {
            if (isIntroPhase) {
                await speakText(
                    `Hi ${userName}, it is great to meet you today. I will be conducting your ${mode || "Technical"} interview for ${role || "this role"}.`
                );
                if (cancelled || !isMountedRef.current) return;

                await speakText(
                    `I will ask you ${questions.length} questions. Answer naturally using your microphone or by typing. Let's begin.`
                );
                if (cancelled || !isMountedRef.current) return;

                setIsIntroPhase(false);
            } else if (currentQuestion) {
                await new Promise((r) => setTimeout(r, 350));
                if (cancelled || !isMountedRef.current) return;

                if (currentIndex === questions.length - 1) {
                    await speakText("Alright, this is our final and most challenging question.");
                    if (cancelled || !isMountedRef.current) return;
                }

                await speakText(currentQuestion.question);
            }
        };

        runPrompt();

        return () => {
            cancelled = true;
            if (window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
        };
    }, [isIntroPhase, currentIndex, currentQuestion, questions.length, role, mode, userName, speakText]);

    // Initialize Web Speech Recognition
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = "en-US";
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
            if (isMountedRef.current) setIsListening(true);
        };

        recognition.onresult = (event) => {
            let finalChunk = "";
            let interimChunk = "";

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalChunk += transcript + " ";
                } else {
                    interimChunk += transcript;
                }
            }

            if (finalChunk.trim()) {
                setAnswer((prev) => {
                    const sep = prev && !prev.endsWith(" ") ? " " : "";
                    return (prev + sep + finalChunk).trimStart();
                });
            }
            setInterimText(interimChunk);
        };

        recognition.onerror = (event) => {
            if (event.error === "not-allowed" || event.error === "service-not-allowed") {
                shouldListenRef.current = false;
                if (isMountedRef.current) {
                    setIsMicOn(false);
                    setIsListening(false);
                }
            }
        };

        recognition.onend = () => {
            if (isMountedRef.current) {
                setIsListening(false);
                setInterimText("");
            }
            if (shouldListenRef.current && isMountedRef.current) {
                try {
                    recognition.start();
                } catch {
                    // ignore already-started error
                }
            }
        };

        recognitionRef.current = recognition;
    }, []);

    // Sync microphone state so it pauses while AI speaks or during evaluation
    useEffect(() => {
        const recognition = recognitionRef.current;
        if (!recognition) return;

        const canListen =
            isMicOn && !isIntroPhase && !isAIPlaying && !isSubmitting && !feedbackData;

        shouldListenRef.current = canListen;

        if (canListen) {
            try {
                recognition.start();
            } catch {
                // already running
            }
        } else {
            try {
                recognition.stop();
            } catch {
                // already stopped
            }
        }
    }, [isMicOn, isIntroPhase, isAIPlaying, isSubmitting, feedbackData]);

    const submitCurrentAnswer = useCallback(
        async (isAuto = false) => {
            if (isSubmitting || feedbackData || !currentQuestion) return;

            shouldListenRef.current = false;
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.stop();
                } catch {
                    // ignore
                }
            }
            if (window.speechSynthesis) {
                window.speechSynthesis.cancel();
                setIsAIPlaying(false);
            }

            setIsSubmitting(true);
            setSubmitError("");

            const totalLimit = currentQuestion.timeLimit || 60;
            const timeTaken = isAuto ? totalLimit : Math.max(0, totalLimit - timeLeft);
            const finalAnswer = `${answerRef.current} ${interimTextRef.current}`.trim();
            if (interimTextRef.current.trim()) {
                setAnswer(finalAnswer);
                setInterimText("");
            }

            try {
                const res = await axios.post(
                    `${API_URL}/interview/submit-answer`,
                    {
                        interviewId,
                        questionIndex: currentIndex,
                        answer: finalAnswer,
                        timeTaken,
                    },
                    { withCredentials: true }
                );

                if (!isMountedRef.current) return;

                setFeedbackData(res.data);
                if (res.data.feedback) {
                    speakText(res.data.feedback);
                }
            } catch (err) {
                if (!isMountedRef.current) return;
                autoSubmittedRef.current = false;
                setSubmitError(
                    err.response?.data?.message || "Failed to evaluate answer. Please try submitting again."
                );
            } finally {
                if (isMountedRef.current) setIsSubmitting(false);
            }
        },
        [isSubmitting, feedbackData, currentQuestion, timeLeft, interviewId, currentIndex, speakText]
    );

    // Countdown timer per question (paused while intro, AI speaking, submitting, or viewing feedback)
    useEffect(() => {
        if (isIntroPhase || isAIPlaying || isSubmitting || feedbackData || !currentQuestion) {
            return;
        }

        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [isIntroPhase, isAIPlaying, isSubmitting, feedbackData, currentQuestion]);

    // Auto-submit once when timer hits 0
    useEffect(() => {
        if (
            timeLeft === 0 &&
            !isIntroPhase &&
            !isSubmitting &&
            !feedbackData &&
            !autoSubmittedRef.current
        ) {
            autoSubmittedRef.current = true;
            submitCurrentAnswer(true);
        }
    }, [timeLeft, isIntroPhase, isSubmitting, feedbackData, submitCurrentAnswer]);

    const handleNextQuestion = async () => {
        if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
            setIsAIPlaying(false);
        }
        setSubtitle("");

        if (currentIndex < questions.length - 1) {
            const nextIdx = currentIndex + 1;
            autoSubmittedRef.current = false;
            setAnswer("");
            setInterimText("");
            setFeedbackData(null);
            setSubmitError("");
            setTimeLeft(questions[nextIdx]?.timeLimit || 60);
            setCurrentIndex(nextIdx);
        } else {
            setIsFinishing(true);
            setSubmitError("");
            try {
                const res = await axios.post(
                    `${API_URL}/interview/finish`,
                    { interviewId },
                    { withCredentials: true }
                );
                if (isMountedRef.current && onFinish) {
                    onFinish(res.data);
                }
            } catch (err) {
                if (isMountedRef.current) {
                    setSubmitError(
                        err.response?.data?.message || "Failed to finalize report. Please try again."
                    );
                }
            } finally {
                if (isMountedRef.current) setIsFinishing(false);
            }
        }
    };

    const handleSkipIntro = () => {
        if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        setIsAIPlaying(false);
        setSubtitle("");
        setIsIntroPhase(false);
    };

    const handleToggleVoice = () => {
        if (isVoiceEnabled && window.speechSynthesis) {
            window.speechSynthesis.cancel();
            setIsAIPlaying(false);
        }
        setIsVoiceEnabled((prev) => !prev);
    };

    const progressPercent = questions.length
        ? ((currentIndex + (feedbackData ? 1 : 0)) / questions.length) * 100
        : 0;

    return (
        <div className="live-interview-shell">
            <div className="live-topbar">
                <div className="live-progress-wrap">
                    <div className="live-progress-meta">
                        <span>
                            Question <strong>{currentIndex + 1}</strong> of{" "}
                            <strong>{questions.length}</strong>
                        </span>
                        {currentQuestion?.difficulty && (
                            <span className={`difficulty-pill diff-${currentQuestion.difficulty}`}>
                                {currentQuestion.difficulty}
                            </span>
                        )}
                    </div>
                    <div className="live-progress-bar">
                        <div className="live-progress-fill" style={{ width: `${progressPercent}%` }} />
                    </div>
                </div>

                <div className="live-voice-controls">
                    <select
                        value={voiceGender}
                        onChange={(e) => setVoiceGender(e.target.value)}
                        aria-label="Interviewer Voice"
                    >
                        <option value="Female">Female Voice</option>
                        <option value="Male">Male Voice</option>
                    </select>

                    <button
                        type="button"
                        className="icon-pill-btn"
                        onClick={handleToggleVoice}
                        title={isVoiceEnabled ? "Mute AI Voice" : "Unmute AI Voice"}
                    >
                        {isVoiceEnabled ? <FaVolumeUp /> : <FaVolumeMute />}
                        <span>{isVoiceEnabled ? "Voice On" : "Muted"}</span>
                    </button>

                    {onExit && (
                        <button type="button" className="exit-interview-btn" onClick={onExit}>
                            Exit
                        </button>
                    )}
                </div>
            </div>

            <div className="live-interview-grid">
                {/* Left Column: AI Interviewer Card & Timer */}
                <div className="ai-interviewer-panel">
                    <div className={`ai-avatar-circle ${isAIPlaying ? "speaking" : ""}`}>
                        <Bot size={54} />
                    </div>

                    <h3>PrepAI Interviewer</h3>
                    <span className={`status-badge ${isAIPlaying ? "speaking" : ""}`}>
                        {isIntroPhase
                            ? "Introducing session..."
                            : isAIPlaying
                            ? "AI Speaking..."
                            : isSubmitting
                            ? "Evaluating answer..."
                            : feedbackData
                            ? "Reviewing feedback"
                            : isListening
                            ? "Listening to you..."
                            : "Waiting for your answer"}
                    </span>

                    <div className={`voice-indicator ${isAIPlaying ? "animated" : ""}`}>
                        <span />
                        <span />
                        <span />
                        <span />
                        <span />
                    </div>

                    {subtitle && (
                        <div className="subtitle-box">
                            <p>"{subtitle}"</p>
                        </div>
                    )}

                    {!isIntroPhase && (
                        <div className="timer-panel">
                            <Timer timeLeft={timeLeft} totalTime={currentQuestion?.timeLimit || 60} />
                            <small>
                                {isAIPlaying
                                    ? "Timer paused while AI speaks"
                                    : feedbackData
                                    ? "Timer paused"
                                    : "Remaining time"}
                            </small>
                        </div>
                    )}
                </div>

                {/* Right Column: Question, Answer Input, Controls, Feedback */}
                <div className="question-answer-panel">
                    {isIntroPhase ? (
                        <div className="intro-card">
                            <h2>Welcome, {userName}!</h2>
                            <p>
                                Your personalized <strong>{mode}</strong> interview for{" "}
                                <strong>{role}</strong> is starting now. Listen to the greeting or
                                jump straight to the first question.
                            </p>
                            <button type="button" className="btn-primary" onClick={handleSkipIntro}>
                                Skip Intro & Start Question 1 <FaArrowRight />
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="question-card">
                                <div className="question-card-top">
                                    <span>Question {currentIndex + 1}</span>
                                    <button
                                        type="button"
                                        className="replay-btn"
                                        onClick={() => speakText(currentQuestion?.question)}
                                        disabled={isAIPlaying}
                                    >
                                        <FaRedo /> Replay Question
                                    </button>
                                </div>
                                <h2>{currentQuestion?.question}</h2>
                            </div>

                            <div className="answer-box-wrap">
                                <div className="answer-box-header">
                                    <label>Your Answer</label>
                                    {!speechSupported ? (
                                        <span className="mic-hint">
                                            Voice dictation unavailable in this browser — type your answer below.
                                        </span>
                                    ) : (
                                        <span className="mic-hint">
                                            {isListening
                                                ? "Microphone active — speak clearly..."
                                                : "Click microphone to dictate or type directly"}
                                        </span>
                                    )}
                                </div>

                                <textarea
                                    rows={6}
                                    placeholder="Speak into your microphone or type your answer here..."
                                    value={answer}
                                    onChange={(e) => setAnswer(e.target.value)}
                                    disabled={isSubmitting || Boolean(feedbackData)}
                                />

                                {interimText && (
                                    <p className="interim-transcript">Listening: {interimText}</p>
                                )}
                            </div>

                            {submitError && <div className="error-banner">{submitError}</div>}

                            {!feedbackData ? (
                                <div className="answer-actions">
                                    <button
                                        type="button"
                                        className={`mic-toggle-btn ${isMicOn ? "active" : ""}`}
                                        onClick={() => setIsMicOn((prev) => !prev)}
                                        disabled={!speechSupported || isSubmitting}
                                    >
                                        {isMicOn ? <FaMicrophone /> : <FaMicrophoneSlash />}
                                        <span>{isMicOn ? "Mic On" : "Start Speaking"}</span>
                                    </button>

                                    <button
                                        type="button"
                                        className="submit-answer-btn"
                                        onClick={() => submitCurrentAnswer(false)}
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting
                                            ? "Evaluating Answer..."
                                            : answer.trim()
                                            ? "Submit Answer"
                                            : "Skip Question"}
                                    </button>
                                </div>
                            ) : (
                                <div className="feedback-result-card">
                                    <div className="feedback-card-header">
                                        <h4>
                                            <FaCheckCircle /> AI Evaluation
                                        </h4>
                                        <span className="feedback-score-badge">
                                            Score: {feedbackData.score ?? 0} / 10
                                        </span>
                                    </div>

                                    <p className="feedback-text">{feedbackData.feedback}</p>

                                    <div className="feedback-mini-metrics">
                                        <span>Confidence: {feedbackData.confidence ?? 0}/10</span>
                                        <span>Communication: {feedbackData.communication ?? 0}/10</span>
                                        <span>Correctness: {feedbackData.correctness ?? 0}/10</span>
                                    </div>

                                    <button
                                        type="button"
                                        className="next-question-btn"
                                        onClick={handleNextQuestion}
                                        disabled={isFinishing}
                                    >
                                        {isFinishing
                                            ? "Generating Final Report..."
                                            : currentIndex < questions.length - 1
                                            ? "Next Question"
                                            : "Finish & View Final Report"}
                                        <FaArrowRight />
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Startinterview;
