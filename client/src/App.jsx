import { useRef, useState } from "react";
import { speak, hush } from "./voice.js";

const SHARKS = { Vikram: "💰", Meera: "🛠️", Kabir: "🚀" };

export default function App() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [shown, setShown] = useState(0); // how many debate lines are visible
  const [done, setDone] = useState(false);
  const run = useRef(0); // changes whenever an old show must stop

  async function playShow(debate) {
    const id = ++run.current;
    hush();
    setDone(false);
    for (let i = 0; i < debate.length; i++) {
      if (run.current !== id) return;
      setShown(i + 1);
      await speak(debate[i].shark, debate[i].line);
    }
    if (run.current === id) setDone(true);
  }

  function skip() {
    run.current++;
    hush();
    setShown(result.debate.length);
    setDone(true);
  }

  async function roast(e) {
    e.preventDefault();
    run.current++;
    hush();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
      playShow(data.debate);
    } catch (err) {
      setError(err.message || "Something went wrong. Is the server running?");
    } finally {
      setLoading(false);
    }
  }

  const speaking = result && !done ? result.debate[shown - 1]?.shark : null;
  const yes = result?.votes.filter((v) => v.invest).length;

  return (
    <main>
      <h1>🦈 Roast My Code Arena</h1>
      <form onSubmit={roast}>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/owner/repo" required />
        <button disabled={loading}>{loading ? "Sharks are reading..." : "Enter the tank"}</button>
      </form>
      {error && <p className="error">{error}</p>}

      <section className="sharks">
        {Object.entries(SHARKS).map(([name, icon]) => (
          <div key={name} className={speaking === name ? "shark active" : "shark"}>
            <span>{icon}</span>{name}
          </div>
        ))}
      </section>

      {result && (
        <>
          <h2>{result.repo}</h2>
          {result.debate.slice(0, shown).map((d, i) => (
            <p key={i} className="line"><b>{SHARKS[d.shark]} {d.shark}:</b> {d.line}</p>
          ))}
          {!done && <button onClick={skip}>Skip to verdict</button>}
          {done && (
            <div className="verdict">
              <h2>{yes >= 2 ? "✅ DEAL!" : "❌ NO DEAL"} · {result.score}/100</h2>
              {result.votes.map((v) => (
                <p key={v.shark}><b>{v.shark} {v.invest ? "is in" : "is out"}:</b> {v.reason}</p>
              ))}
              <h3>Fix these and pitch again</h3>
              <ol>{result.fixes.map((f, i) => <li key={i}>{f}</li>)}</ol>
              <button onClick={() => playShow(result.debate)}>Replay</button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
