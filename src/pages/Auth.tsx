import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

interface AuthProps {
  mode: "sign-in" | "sign-up";
}

export function Auth({ mode }: AuthProps) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    return <Navigate to="/profilo" replace />;
  }

  const isSignUp = mode === "sign-up";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (isSignUp) {
        await register(email, password);
      } else {
        await login(email, password);
      }
      navigate("/profilo");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Errore durante l'autenticazione."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-white p-8 shadow-xs animate-rise">
      <div className="text-center">
        <span className="mx-auto grid size-11 place-items-center rounded-xl bg-primary font-heading text-sm font-black text-white shadow-xs">
          LGR
        </span>
        <h1 className="mt-4 font-heading text-2xl font-black text-zinc-900">
          {isSignUp ? "Crea il tuo account" : "Accedi alla LGR"}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          {isSignUp
            ? "Registrati per scegliere il tuo nickname e fino a 2 deck."
            : "Inserisci email e password per gestire il tuo profilo e i duelli."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-bold uppercase tracking-wider text-zinc-600"
          >
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            placeholder="duellante@esempio.it"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-red-100"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-bold uppercase tracking-wider text-zinc-600"
          >
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={6}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            placeholder="Almeno 6 caratteri"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-red-100"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-red-700 disabled:opacity-60"
        >
          {submitting
            ? "Attendere..."
            : isSignUp
              ? "Registrati"
              : "Accedi"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-zinc-600">
        {isSignUp ? (
          <>
            Hai già un account?{" "}
            <Link to="/sign-in" className="font-bold text-primary hover:underline">
              Accedi
            </Link>
          </>
        ) : (
          <>
            Non hai ancora un account?{" "}
            <Link to="/sign-up" className="font-bold text-primary hover:underline">
              Registrati
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
