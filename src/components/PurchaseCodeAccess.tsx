import { useState } from "react";

export function PurchaseCodeAccess() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <form className="space-y-2" onSubmit={async event => {
      event.preventDefault();
      if (loading) return;
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/temporary-access", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }),
        });
        const result = await response.json();
        if (response.ok && result.active) window.location.assign("/acesso-temporario");
        else setError(result.error || "Não foi possível verificar o código.");
      } catch {
        setError("Não foi possível verificar o código. Tente novamente.");
      } finally {
        setLoading(false);
      }
    }}>
      <label className="block text-left text-sm font-semibold text-slate-800">
        Código de compra para acesso temporário
        <input type="password" autoComplete="off" value={code} onChange={event => setCode(event.target.value)} required maxLength={128} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" />
      </label>
      <button disabled={loading} className="min-h-11 w-full rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
        {loading ? "Verificando…" : "Entrar com código de compra"}
      </button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
  );
}
