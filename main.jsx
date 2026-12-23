import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const clock = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const brand = (
  <strong className="brand">
    <i>✓</i> Quiz Desk
  </strong>
);

function App() {
  const [user, setUser] = useState(() =>
    JSON.parse(sessionStorage.getItem("user")),
  );
  const [page, show] = useState("Quizzes"),
    [signup, toggle] = useState(false);
  const [list, setList] = useState([]),
    [rows, setRows] = useState([]),
    [quiz, select] = useState(null);
  const [attempt, setAttempt] = useState(null),
    [result, setResult] = useState(null);
  const [index, jump] = useState(0),
    [left, tick] = useState(0);
  const [error, warn] = useState(""),
    [busy, wait] = useState(false);
  function session(u) {
    sessionStorage.setItem("user", JSON.stringify(u));
    setUser(u);
    show("Quizzes");
    setAttempt(null);
    setList([]);
    setRows([]);
    warn("");
    toggle(false);
  }
  async function api(path, data, method = data ? "POST" : "GET") {
    const response = await fetch(API_ORIGIN + "/api/" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + user?.token,
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      if (response.status === 401 && user) session(null);
      throw Error(
        {
          400: "Check your inputs and use four distinct options for each question.",
          401: user
            ? "Session expired. Sign in again."
            : "Incorrect username or password.",
          403: "You don’t have permission.",
          409: attempt
            ? "This attempt has closed. Submit to see your result."
            : "That name is already in use.",
        }[response.status] ||
          "Couldn’t complete the request. Please try again.",
      );
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }
  async function run(fn) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      await fn();
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const refresh = async () => setList(await api("quizzes"));
  useEffect(() => {
    if (user) run(refresh);
  }, [user]);
  function go(tab, q) {
    run(async () => {
      if (tab === "Quizzes") await refresh();
      if (tab === "History") setRows(await api("history"));
      if (tab === "Leaderboard") {
        const chosen = q || list[0];
        if (!chosen) return;
        select(chosen);
        setRows(await api("quizzes/" + chosen.id + "/leaderboard"));
      }
      show(tab);
    });
  }
  function start(q) {
    run(async () => {
      const data = await api("quizzes/" + q.id + "/start", {});
      select(q);
      jump(Math.max(0, data.answers.indexOf(-1)));
      tick(Math.ceil(data.remainingMs / 1000));
      setAttempt({ ...data, end: Date.now() + data.remainingMs });
    });
  }
  function finish(id, title) {
    run(async () => {
      const data = await api("attempts/" + id + "/finish", {});
      setAttempt(null);
      setResult({ ...data, title });
      show("Result");
    });
  }
  useEffect(() => {
    if (!attempt) return;
    const timer = setInterval(
      () => tick(Math.max(0, Math.ceil((attempt.end - Date.now()) / 1000))),
      250,
    );
    return () => clearInterval(timer);
  }, [attempt]);
  useEffect(() => {
    if (attempt && !left && !busy && !error) finish(attempt.id, quiz.title);
  }, [left, busy, error, attempt]);
  const notice = error && <p role="alert">{error}</p>;
  if (!user)
    return (
      <main className="auth">
        <section className="cover">
          {brand}
          <div className="sample">
            <small>JAVA FUNDAMENTALS</small>
            <h3>Which collection stores unique elements?</h3>
            <div> A　 ArrayList</div>
            <div className="right">
              {" "}
              B　 HashSet <b>✓</b>
            </div>
          </div>
          <h2>Practice at your pace.</h2>
          <p>
            Take timed quizzes, review your answers and track your best scores.
          </p>
        </section>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.target));
            run(async () =>
              session(await api(signup ? "register" : "login", data)),
            );
          }}
        >
          <small>{signup ? "STUDENT REGISTRATION" : "ACCOUNT ACCESS"}</small>
          <h1>{signup ? "Create account" : "Welcome back"}</h1>
          <p>
            {signup
              ? "Your username appears on leaderboards."
              : "Sign in to your Quiz Desk account."}
          </p>
          <label>
            Username
            <input
              name="username"
              required
              pattern="[a-zA-Z0-9_]{3,32}"
              title="3–32 letters, numbers or underscores"
              placeholder="Your username"
              autoComplete="username"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              required
              type="password"
              minLength="8"
              maxLength="72"
              placeholder="At least 8 characters"
              autoComplete={signup ? "new-password" : "current-password"}
            />
          </label>
          {notice}
          <button disabled={busy}>
            {signup ? "Create account" : "Sign in"}　→
          </button>
          <p>
            {signup ? "Already registered?" : "New student?"}{" "}
            <button
              className="link"
              type="button"
              onClick={() => {
                toggle(!signup);
                warn("");
              }}
            >
              {signup ? "Sign in" : "Create account"}
            </button>
          </p>
        </form>
      </main>
    );
  if (attempt) {
    const question = attempt.questions[index],
      done = attempt.answers.filter((v) => v >= 0).length;
    return (
      <main className="exam">
        <header>
          {brand}
          <b className={left < 15 ? "urgent" : "pill"}>◷ {clock(left)}</b>
        </header>
        <h2>{quiz.title}</h2>
        <p>
          {done} of {attempt.questions.length} answered
        </p>
        <nav>
          {attempt.answers.map((a, i) => (
            <button
              key={i}
              className={i === index ? "" : a >= 0 ? "saved" : "soft"}
              onClick={() => jump(i)}
            >
              {i + 1}
            </button>
          ))}
        </nav>
        <article>
          <small>QUESTION {index + 1}</small>
          <h2>{question.prompt}</h2>
          {question.options.map((o, i) => (
            <button
              key={i}
              disabled={!left || busy}
              aria-pressed={attempt.answers[index] === i}
              className="option"
              onClick={() =>
                run(async () => {
                  await api(
                    "attempts/" + attempt.id,
                    { question: index, option: i },
                    "PUT",
                  );
                  const answers = [...attempt.answers];
                  answers[index] = i;
                  setAttempt({ ...attempt, answers });
                })
              }
            >
              <span>{"ABCD"[i]}</span>
              {o}
            </button>
          ))}
          {notice}
          <footer>
            <button
              className="soft"
              disabled={!index}
              onClick={() => jump(index - 1)}
            >
              Back
            </button>
            {left > 0 && index < attempt.questions.length - 1 ? (
              <button onClick={() => jump(index + 1)}>Next →</button>
            ) : (
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    !left ||
                    done === attempt.questions.length ||
                    confirm("Submit with unanswered questions?")
                  )
                    finish(attempt.id, quiz.title);
                }}
              >
                Submit quiz
              </button>
            )}
          </footer>
        </article>
        <p>
          {busy ? "Saving…" : "Answers save automatically."}{" "}
          <button
            className="link"
            disabled={busy}
            onClick={() => {
              setAttempt(null);
              go("Quizzes");
            }}
          >
            Leave quiz (timer continues)
          </button>
        </p>
      </main>
    );
  }
  return (
    <>
      <header>
        <div className="bar">
          {brand}
          <nav>
            {[
              "Quizzes",
              user.admin ? "Create quiz" : "History",
              "Leaderboard",
            ].map((t) => (
              <button
                disabled={busy}
                key={t}
                className={page === t ? "soft" : "link"}
                onClick={() => go(t)}
              >
                {t}
              </button>
            ))}
          </nav>
          <div>
            <b>{user.username}</b> ·{" "}
            <button
              className="link"
              disabled={busy}
              onClick={() => session(null)}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main>
        {notice}
        {page === "Quizzes" && (
          <>
            <small>
              {user.admin ? "ADMIN WORKSPACE" : "STUDENT WORKSPACE"}
            </small>
            <h1>{user.admin ? "Quiz library" : "Choose a quiz"}</h1>
            <p>
              {user.admin
                ? "Publish a new assessment or check the standings."
                : "Your timer starts when you open a quiz. You can retake it anytime."}
            </p>
            <section className="grid">
              {list.map((q, i) => (
                <article key={q.id}>
                  <div className={"icon c" + (i % 3)}>
                    {q.title.slice(0, 2).toUpperCase()}
                  </div>
                  <h2>{q.title}</h2>
                  <p>
                    {q.total} question{q.total === 1 ? "" : "s"}　·　
                    {clock(q.seconds)} min
                  </p>
                  {!user.admin && (
                    <p>
                      Best score　
                      <b>{q.best == null ? "—" : q.best + " / " + q.total}</b>
                    </p>
                  )}
                  <footer>
                    {!user.admin && (
                      <button disabled={busy} onClick={() => start(q)}>
                        {q.latest > Date.now()
                          ? "Resume"
                          : q.best == null
                            ? "Start quiz"
                            : "Retake"}{" "}
                        →
                      </button>
                    )}
                    <button
                      className="link"
                      onClick={() => go("Leaderboard", q)}
                    >
                      Leaderboard
                    </button>
                  </footer>
                </article>
              ))}
            </section>
          </>
        )}
        {page === "Create quiz" && (
          <Builder
            busy={busy}
            publish={(draft) =>
              run(async () => {
                await api("quizzes", draft);
                await refresh();
                show("Quizzes");
              })
            }
          />
        )}
        {page === "History" && (
          <>
            <h1>Result history</h1>
            <p>Review any past attempt, including timed-out quizzes.</p>
            {rows.map((r) => (
              <article className="row" key={r.id}>
                <div>
                  <b>{r.title}</b>
                  <p>{new Date(r.finished).toLocaleString()}</p>
                </div>
                <b>
                  {r.score} / {r.total}
                </b>
                <button className="soft" onClick={() => finish(r.id, r.title)}>
                  Review
                </button>
              </article>
            ))}
            {!rows.length && (
              <article>
                No attempts yet. Complete a quiz to see your results here.
              </article>
            )}
          </>
        )}
        {page === "Leaderboard" && (
          <>
            <h1>Leaderboard</h1>
            <select
              aria-label="Quiz"
              value={quiz.id}
              onChange={(e) =>
                go(
                  page,
                  list.find((q) => q.id === e.target.value),
                )
              }
            >
              {list.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title}
                </option>
              ))}
            </select>
            <p>Best score per student · Equal scores share a rank</p>
            {rows.map((r) => (
              <article className="row" key={r.student}>
                <strong className="pill">#{r.place}</strong>
                <b>
                  {r.student}
                  {r.student === user.username ? " (you)" : ""}
                </b>
                <b>
                  {r.best} / {quiz.total}
                </b>
              </article>
            ))}
            {!rows.length && <article>No scores yet for this quiz.</article>}
          </>
        )}
        {page === "Result" && (
          <>
            <small>{result.title}</small>
            <h1>
              You scored {result.score} / {result.review.length}
            </h1>
            <button onClick={() => go("Quizzes")}>Back to quizzes</button>
            {result.review.map(({ question, answer, explanation }, i) => (
              <article key={i}>
                <small>
                  {result.answers[i] === answer
                    ? "✓ CORRECT"
                    : result.answers[i] < 0
                      ? "SKIPPED"
                      : "INCORRECT"}
                </small>
                <h3>
                  {i + 1}. {question.prompt}
                </h3>
                <p>
                  Your answer ·{" "}
                  {question.options[result.answers[i]] ?? "Skipped"}
                </p>
                <b>Correct answer · {question.options[answer]}</b>
                <p>{explanation}</p>
              </article>
            ))}
          </>
        )}
      </main>
    </>
  );
}

function Builder({ publish, busy }) {
  const [ids, set] = useState([0]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.target));
        publish({
          title: data.title,
          seconds: +data.seconds,
          items: ids.map((id) => ({
            question: {
              prompt: data["q" + id],
              options: [0, 1, 2, 3].map((i) => data[id + "o" + i]),
            },
            answer: +data["a" + id],
            explanation: data["e" + id],
          })),
        });
      }}
    >
      <h1>Create quiz</h1>
      <label>
        Quiz title
        <input required name="title" maxLength="90" />
      </label>
      <label>
        Time limit in seconds
        <input
          type="number"
          required
          name="seconds"
          min="10"
          max="3600"
          defaultValue="120"
        />
      </label>
      {ids.map((id, n) => (
        <article key={id}>
          <small>QUESTION {n + 1}</small>
          <input
            required
            name={"q" + id}
            placeholder="Question text"
            maxLength="500"
          />
          <div className="grid">
            {[0, 1, 2, 3].map((i) => (
              <input
                required
                key={i}
                name={id + "o" + i}
                maxLength="200"
                placeholder={"Option " + "ABCD"[i]}
              />
            ))}
          </div>
          <label>
            Correct option
            <select name={"a" + id}>
              {[0, 1, 2, 3].map((i) => (
                <option key={i} value={i}>
                  {"ABCD"[i]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Explanation
            <input required name={"e" + id} maxLength="500" />
          </label>
          {ids.length > 1 && (
            <button
              type="button"
              className="link"
              onClick={() => set(ids.filter((x) => x !== id))}
            >
              Remove question
            </button>
          )}
        </article>
      ))}
      <footer>
        <button
          type="button"
          className="soft"
          disabled={ids.length >= 50}
          onClick={() => set([...ids, Date.now()])}
        >
          + Add question
        </button>
        <button disabled={busy}>Publish quiz</button>
      </footer>
    </form>
  );
}
createRoot(document.getElementById("root")).render(<App />);
