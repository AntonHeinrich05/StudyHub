import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CalendarCheck2, Eye, EyeOff, GraduationCap, ListChecks, Sun } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useKeyboardViewport } from "@/hooks/useKeyboardViewport";
import { GoogleSignIn } from "@/components/auth/GoogleSignIn";
import { errorMessage } from "@/lib/api";
import { PillButton } from "@/components/ios/Form";
import { cn } from "@/lib/utils";

const Field = ({ label, trailing, ...props }) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.18em] text-fg3">{label}</span>
    <span className="flex items-center rounded-xl bg-surface2 ring-tint/60 transition-shadow focus-within:ring-2">
      <input {...props} className="w-full bg-transparent px-4 py-3 text-[16px] text-fg outline-none placeholder:text-fg3" />
      {trailing}
    </span>
  </label>
);

const FEATURES = [
  { icon: GraduationCap, text: "Wochenübersicht pro Fach: Übung, Nacharbeiten, Aufgaben, Notizen" },
  { icon: CalendarCheck2, text: "Stundenplan mit Ausfällen & Online-Terminen" },
  { icon: ListChecks, text: "To-dos für heute & morgen, Sammelstelle, Dailies, Erinnerungen" },
];

export default function LoginPage() {
  const { user, login, register } = useAuth();
  useKeyboardViewport();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  useEffect(() => { if (user) navigate("/", { replace: true }); }, [user, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(errorMessage(err, "Anmeldung fehlgeschlagen"));
    } finally { setBusy(false); }
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="login-page bg-canvas text-fg" data-testid="login-page">
      <section className="login-brand relative lg:grain lg:flex lg:flex-col lg:justify-between lg:overflow-hidden lg:bg-surface">
        <div className="flex items-center gap-2.5" data-testid="login-brand">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-fg text-canvas"><Sun size={18} /></span>
          <span className="font-display text-2xl font-bold" data-testid="login-brand-name">Uniplaner</span>
        </div>
        <div className="mt-8">
          <h1 className="font-display text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">Dein Semester.<br />Im Griff.</h1>
          <p className="mt-3 max-w-md text-sm text-fg2 sm:text-base">Fächer, Stundenplan, To-dos und Wochenplanung – alles an einem Ort, damit nichts mehr vergessen wird.</p>
          <ul className="mt-6 hidden space-y-3 lg:block">
            {FEATURES.map(({ icon: Icon, text }, i) => (
              <li key={text} className="anim-in flex items-center gap-3 text-sm text-fg2" style={{ animationDelay: `${i * 120}ms` }}><span className="grid h-9 w-9 place-items-center rounded-xl bg-surface2 text-fg"><Icon size={18} /></span>{text}</li>
            ))}
          </ul>
        </div>
        <div className="hidden lg:block" />
      </section>
      <section className="login-form-section">
        <form onSubmit={submit} className="w-full max-w-sm space-y-3" data-testid="login-form">
          <GoogleSignIn onSignedIn={() => navigate("/", { replace: true })} />
          <div className="flex items-center gap-3 py-1 text-xs text-fg2"><span className="h-px flex-1 bg-line" />oder mit E-Mail<span className="h-px flex-1 bg-line" /></div>
          <div className="inline-flex rounded-full bg-surface p-1" data-testid="auth-mode-toggle">
            {[["login", "Anmelden"], ["register", "Registrieren"]].map(([m, label]) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded-full px-5 py-2 text-sm font-medium transition-colors", mode === m ? "bg-fg text-canvas" : "text-fg2")} data-testid={`auth-mode-${m}`}>{label}</button>
            ))}
          </div>
          {mode === "register" && <Field label="Name" value={form.name} onChange={set("name")} placeholder="Anton" required data-testid="auth-name" />}
          <Field label="E-Mail" type="email" value={form.email} onChange={set("email")} placeholder="du@st.ovgu.de" required autoComplete="email" data-testid="auth-email" />
          <Field label="Passwort" type={showPw ? "text" : "password"} value={form.password} onChange={set("password")} placeholder="••••••••" required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} data-testid="auth-password"
            trailing={<button type="button" onClick={() => setShowPw((s) => !s)} className="grid h-11 w-11 shrink-0 place-items-center text-fg2" aria-label="Passwort anzeigen" data-testid="toggle-password">{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button>} />
          <PillButton type="submit" disabled={busy} data-testid="auth-submit">{busy ? "Bitte warten…" : mode === "login" ? "Anmelden" : "Konto erstellen"}</PillButton>
        </form>
      </section>
    </div>
  );
}
