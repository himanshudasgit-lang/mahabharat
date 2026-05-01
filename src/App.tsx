import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "https://mahabharat-backend-f74t.onrender.com";
const TOKEN_KEY = "mahabharat_api_token";

type User = {
  id: number;
  username: string;
  email: string;
  display_name: string;
  is_admin: boolean;
};

type AuthResponse = {
  token: string;
  token_type: string;
  user: User;
};

type CharacterSummary = {
  id: number;
  level: number;
  name: string;
  clan: string;
  status: "locked" | "unlocked" | "completed";
  is_unlocked: boolean;
  is_completed: boolean;
};

type Incident = {
  title: string;
  detail: string;
};

type CharacterDetail = CharacterSummary & {
  about: string;
  incidents: Incident[];
};

type QuizOption = {
  id: number;
  option_text: string;
  option_order: number;
};

type QuizQuestion = {
  id: number;
  question: string;
  order_num: number;
  options: QuizOption[];
};

type Quiz = {
  character_id: number;
  level: number;
  character_name: string;
  questions: QuizQuestion[];
};

type AnswerResult = {
  question_id: number;
  selected_option_id: number;
  is_correct: boolean;
  correct_option_id: number | null;
  explanation: string;
};

type SubmitResult = {
  score: number;
  total: number;
  passed: boolean;
  progress_status: string;
  unlocked_level: number | null;
  results: AnswerResult[];
};

type ApiError = Error & { status?: number };

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong";
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token: string | null = localStorage.getItem(TOKEN_KEY),
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let detail = `Request failed with ${response.status}`;
    try {
      const payload = await response.json();
      if (payload?.detail) detail = String(payload.detail);
    } catch {
      // Keep the status-based fallback.
    }
    const err = new Error(detail) as ApiError;
    err.status = response.status;
    throw err;
  }

  return response.json() as Promise<T>;
}

function LoginScreen({ onLogin }: { onLogin: (session: AuthResponse) => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAuth = async () => {
    setSubmitting(true);
    setLoginError("");
    try {
      const path = mode === "login" ? "/auth/login" : "/auth/signup";
      const body = mode === "login"
        ? { username, password }
        : { username, email, password, display_name: displayName || username };
      const session = await apiRequest<AuthResponse>(path, {
        method: "POST",
        body: JSON.stringify(body),
      }, null);
      localStorage.setItem(TOKEN_KEY, session.token);
      onLogin(session);
    } catch (err) {
      setLoginError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-bg-grid" />
      <div className="login-box">
        <div className="login-om">ॐ</div>
        <div className="login-title">Mahabharat</div>
        <div className="login-subtitle">The gate of knowledge</div>

        <div className="login-divider">
          <span>{mode === "login" ? "Enter to Begin" : "Create Your Path"}</span>
        </div>

        {loginError && <div className="login-error">! {loginError}</div>}

        <div className="input-group">
          <label>Warrior Name</label>
          <input
            type="text"
            placeholder="Enter your name..."
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && handleAuth()}
          />
        </div>

        {mode === "signup" && (
          <>
            <div className="input-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="Enter your email..."
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && handleAuth()}
              />
            </div>
            <div className="input-group">
              <label>Display Name</label>
              <input
                type="text"
                placeholder="Name shown in the sabha..."
                autoComplete="name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && handleAuth()}
              />
            </div>
          </>
        )}

        <div className="input-group">
          <label>Secret Key</label>
          <input
            type="password"
            placeholder="Enter the sacred key..."
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && handleAuth()}
          />
        </div>

        <button className="login-btn" onClick={handleAuth} disabled={submitting}>
          {submitting
            ? "Opening..."
            : mode === "login"
              ? "Enter the Sabha"
              : "Join the Sabha"}
        </button>

        <button
          className="auth-switch"
          onClick={() => {
            setMode((current) => current === "login" ? "signup" : "login");
            setLoginError("");
          }}
        >
          {mode === "login" ? "Create a new account" : "Use existing account"}
        </button>

        <div className="login-note">Satyameva Jayate</div>
      </div>
    </div>
  );
}

function LeftPanel({
  character,
  loading,
}: {
  character: CharacterDetail | null;
  loading: boolean;
}) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const toggle = (index: number) => setExpanded((prev) => prev === index ? null : index);

  if (loading) {
    return (
      <div className="left-panel">
        <div className="details-empty">
          <div className="om-symbol spin">ॐ</div>
          <p>Loading character...</p>
        </div>
      </div>
    );
  }

  if (!character) {
    return (
      <div className="left-panel">
        <div className="details-empty">
          <div className="om-symbol">ॐ</div>
          <p>Select a character to reveal their story</p>
        </div>
      </div>
    );
  }

  const initials = character.name.split(" ").map((word) => word[0]).join("").slice(0, 2);

  return (
    <div className="left-panel">
      <div className="panel-scroll">
        <div className="char-header">
          <div className="char-avatar">{initials}</div>
          <div className="char-name">{character.name}</div>
          <div className="char-level">Rank {character.level}</div>
        </div>

        <div className="info-section">
          <div className="section-title">About</div>
          <p className="info-text">{character.about}</p>
        </div>

        <div className="info-section">
          <div className="section-title">Clan</div>
          <p className="info-text">{character.clan}</p>
        </div>

        <div className="info-section">
          <div className="section-title">Famous Incidents</div>
          <div className="incident-accordion">
            {character.incidents.map((incident, index) => (
              <div
                key={`${incident.title}-${index}`}
                className={`accordion-item ${expanded === index ? "open" : ""}`}
              >
                <div className="accordion-header" onClick={() => toggle(index)}>
                  <span className="incident-num">{index + 1}</span>
                  <span className="incident-title">{incident.title}</span>
                  <span className="accordion-arrow">{expanded === index ? "^" : "v"}</span>
                </div>
                {expanded === index && (
                  <div className="accordion-body">{incident.detail}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function QuizPanel({
  quiz,
  submitResult,
  loading,
  onCheckAnswer,
  onSubmit,
  onRetry,
}: {
  quiz: Quiz | null;
  submitResult: SubmitResult | null;
  loading: boolean;
  onCheckAnswer: (questionId: number, optionId: number) => Promise<AnswerResult>;
  onSubmit: (answers: Record<number, number>) => Promise<void>;
  onRetry: () => void;
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [results, setResults] = useState<Record<number, AnswerResult>>({});
  const [wrongShake, setWrongShake] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const questions = quiz?.questions ?? [];
  const displayResults = useMemo(
    () => Object.fromEntries((submitResult?.results ?? Object.values(results)).map(
      (result) => [result.question_id, result],
    )) as Record<number, AnswerResult>,
    [results, submitResult],
  );
  const totalQ = questions.length;
  const correctCount = Object.values(displayResults).filter((result) => result.is_correct).length;
  const allAnswered = totalQ > 0 && questions.every((question) => answers[question.id] !== undefined);

  const handleOption = async (question: QuizQuestion, option: QuizOption) => {
    if (answers[question.id] !== undefined || submitting) return;
    setAnswers((current) => ({ ...current, [question.id]: option.id }));
    try {
      const result = await onCheckAnswer(question.id, option.id);
      setResults((current) => ({ ...current, [result.question_id]: result }));
      if (!result.is_correct) {
        setWrongShake(`${result.question_id}-${result.selected_option_id}`);
        window.setTimeout(() => setWrongShake(null), 600);
      }
    } catch {
      setAnswers((current) => {
        const next = { ...current };
        delete next[question.id];
        return next;
      });
      return;
    }
  };

  if (loading) {
    return (
      <div className="quiz-panel">
        <div className="details-empty quiz-empty">
          <div className="om-symbol spin">Om</div>
          <p>Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (!quiz) return null;

  return (
    <div className="quiz-panel">
      <div className="quiz-header">
        <span className="section-title">Quiz - {quiz.character_name}</span>
        <span className="quiz-progress">{correctCount}/{totalQ} correct</span>
      </div>

      {submitResult?.passed && (
        <div className="unlock-banner">
          <span className="unlock-icon">OK</span>
          <span>
            {submitResult.unlocked_level
              ? `Level ${submitResult.unlocked_level} Unlocked`
              : "Quiz Completed"}
          </span>
        </div>
      )}

      <div className="quiz-list">
        {questions.map((question, questionIndex) => (
          <div className="quiz-block" key={question.id}>
            <p className="quiz-q">Q{questionIndex + 1}: {question.question}</p>
            <div className="quiz-options">
              {question.options.map((option, optionIndex) => {
                const result = displayResults[question.id];
                const selectedOptionId = answers[question.id];
                const answered = selectedOptionId !== undefined;
                const isSelected = selectedOptionId === option.id;
                const isCorrect = result?.is_correct && isSelected;
                const isWrong = result && isSelected && !result.is_correct;
                const isShaking = wrongShake === `${question.id}-${option.id}`;

                let cls = "quiz-option";
                if (result && isCorrect) cls += " correct";
                else if (isWrong) cls += " wrong";
                if (isShaking) cls += " shake";

                return (
                  <div
                    key={option.id}
                    className={cls}
                    onClick={async () => {
                      await handleOption(question, option);
                    }}
                  >
                    <span className="opt-label">{String.fromCharCode(65 + optionIndex)}</span>
                    <span className="opt-text">{option.option_text}</span>
                    {result && isCorrect && <span className="opt-tick">✓</span>}
                    {isWrong && <span className="opt-cross">x</span>}
                    {answered && !result && isSelected && <span className="opt-pending">...</span>}
                  </div>
                );
              })}
            </div>
            {submitResult && displayResults[question.id]?.is_correct && displayResults[question.id]?.explanation && (
              <p className="quiz-explanation">{displayResults[question.id].explanation}</p>
            )}
          </div>
        ))}

        <button
          className="quiz-submit"
          disabled={(!allAnswered && !submitResult) || submitting}
          onClick={async () => {
            if (submitResult && !submitResult.passed) {
              setAnswers({});
              setResults({});
              setWrongShake(null);
              onRetry();
              return;
            }
            setSubmitting(true);
            try {
              await onSubmit(answers);
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {submitting
            ? "Submitting..."
            : submitResult && !submitResult.passed
              ? "Try Again"
              : "Submit Quiz"}
        </button>
      </div>
    </div>
  );
}

function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [characterList, setCharacterList] = useState<CharacterSummary[]>([]);
  const [selected, setSelected] = useState<CharacterDetail | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [listLoading, setListLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));
  const [error, setError] = useState<string | null>(null);

  const isLoggedIn = Boolean(token);
  const selectedLevel = selected?.level;

  const completedCount = useMemo(
    () => characterList.filter((character) => character.is_completed).length,
    [characterList],
  );

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setSelected(null);
    setQuiz(null);
    setCharacterList([]);
  }, []);

  const loadCharacters = useCallback(async (activeToken = token) => {
    if (!activeToken) return;
    setListLoading(true);
    setError(null);
    try {
      const data = await apiRequest<CharacterSummary[]>("/characters/", {}, activeToken);
      setCharacterList(data);
    } catch (err) {
      if ((err as ApiError).status === 401) clearSession();
      else setError(errorMessage(err));
    } finally {
      setListLoading(false);
    }
  }, [clearSession, token]);

  useEffect(() => {
    if (!token) {
      return;
    }

    const boot = async () => {
      setListLoading(true);
      try {
        const currentUser = await apiRequest<User>("/auth/me", {}, token);
        setUser(currentUser);
        await loadCharacters(token);
      } catch (err) {
        if ((err as ApiError).status === 401) clearSession();
        else setError(errorMessage(err));
      } finally {
        setListLoading(false);
      }
    };

    boot();
  }, [loadCharacters, token, clearSession]);

  const handleLogin = (session: AuthResponse) => {
    setToken(session.token);
    setUser(session.user);
  };

  const handleCardClick = async (item: CharacterSummary) => {
    if (!item.is_unlocked || !token) return;
    setDetailLoading(true);
    setQuizLoading(true);
    setSelected(null);
    setQuiz(null);
    setSubmitResult(null);
    setError(null);
    try {
      const [detail, quizData] = await Promise.all([
        apiRequest<CharacterDetail>(`/characters/${item.level}`, {}, token),
        apiRequest<Quiz>(`/quiz/${item.level}`, {}, token),
      ]);
      setSelected(detail);
      setQuiz(quizData);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDetailLoading(false);
      setQuizLoading(false);
    }
  };

  const handleCheckAnswer = async (questionId: number, optionId: number) => {
    if (!token) throw new Error("You are not logged in");
    return apiRequest<AnswerResult>("/quiz/check-answer", {
      method: "POST",
      body: JSON.stringify({
        question_id: questionId,
        selected_option_id: optionId,
      }),
    }, token);
  };

  const handleSubmitQuiz = async (answers: Record<number, number>) => {
    if (!token || !quiz) return;
    const result = await apiRequest<SubmitResult>(`/quiz/${quiz.level}/submit`, {
      method: "POST",
      body: JSON.stringify({
        answers: Object.entries(answers).map(([questionId, selectedOptionId]) => ({
          question_id: Number(questionId),
          selected_option_id: selectedOptionId,
        })),
      }),
    }, token);
    setSubmitResult(result);
    await loadCharacters(token);
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await apiRequest("/auth/logout", { method: "POST" }, token);
      } catch {
        // Local logout still clears the UI session.
      }
    }
    clearSession();
  };

  if (!isLoggedIn) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="app">
      <div className="header">
        <h1>Mahabharat Characters</h1>
        <p className="subtitle">
          {user ? `${user.display_name} - ${completedCount} completed` : "Kurukshetra heroes"}
        </p>
        <button className="logout-btn" onClick={handleLogout}>
          Leave Sabha
        </button>
      </div>

      <div className="main-layout">
        <LeftPanel character={selected} loading={detailLoading} />

        <div className="right-panel">
          <div className="grid-section">
            {error && <div className="error-banner">! {error}</div>}

            {listLoading ? (
              <div className="grid-loading">
                <div className="om-symbol spin">Om</div>
              </div>
            ) : (
              <div className="grid">
                {characterList.map((item) => {
                  const isLocked = !item.is_unlocked;
                  const isActive = selectedLevel === item.level;
                  return (
                    <div
                      key={item.id}
                      className={`card ${isActive ? "active" : ""} ${isLocked ? "locked" : ""}`}
                      onClick={() => handleCardClick(item)}
                      title={isLocked ? `Complete Level ${item.level - 1} to unlock` : item.name}
                    >
                      {isLocked ? (
                        <>
                          <div className="lock-icon">Lock</div>
                          <p className="lock-label">Level {item.level}</p>
                        </>
                      ) : (
                        <>
                          <h3>{item.name}</h3>
                          <p>Level {item.level}</p>
                          {item.is_completed && <span className="completed-badge">✓</span>}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {(quiz || quizLoading) && (
            <QuizPanel
              key={quiz?.character_id ?? "loading"}
              quiz={quiz}
              submitResult={submitResult}
              loading={quizLoading}
              onCheckAnswer={async (questionId, optionId) => {
                try {
                  return await handleCheckAnswer(questionId, optionId);
                } catch (err) {
                  setError(errorMessage(err));
                  throw err;
                }
              }}
              onSubmit={async (answers) => {
                try {
                  await handleSubmitQuiz(answers);
                } catch (err) {
                  setError(errorMessage(err));
                  throw err;
                }
              }}
              onRetry={() => setSubmitResult(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
