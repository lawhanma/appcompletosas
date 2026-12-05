import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Router } from "express";

const cookieName = "shopsell_temporary_access";
const sessionMs = 8 * 60 * 60 * 1000;
const attemptWindowMs = 15 * 60 * 1000;
const attempts = new Map<string, { count: number; expires: number }>();
export function createTemporaryAccess() {
  const temporaryAccess = Router();
  const codeHashes = (process.env.TEMP_ACCESS_CODE_HASHES ?? "")
    .split(",").map(value => value.trim()).filter(value => /^[a-f0-9]{64}$/.test(value));
  const secret = process.env.TEMP_ACCESS_SECRET ?? "";
  const enabled = secret.length >= 32 && codeHashes.length > 0;
  const sign = (payload: string) => createHmac("sha256", secret).update(payload).digest("hex");

  function equalHex(left: string, right: string) {
    return /^[a-f0-9]{64}$/.test(left) && timingSafeEqual(Buffer.from(left, "hex"), Buffer.from(right, "hex"));
  }

  temporaryAccess.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  temporaryAccess.post("/", (req, res) => {
    if (!enabled) return res.status(503).json({ error: "Acesso temporário indisponível." });
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    if (!code || code.length > 128) return res.status(400).json({ error: "Digite seu código de compra." });

    const now = Date.now();
    const ip = (process.env.VERCEL ? req.get("x-vercel-forwarded-for") : undefined) || req.ip || "unknown";
    let attempt = attempts.get(ip);
    if (!attempt || now >= attempt.expires) {
      if (attempts.size >= 4096) {
        for (const [key, entry] of attempts) if (entry.expires <= now) attempts.delete(key);
        if (attempts.size >= 4096) return res.status(429).json({ error: "Muitas tentativas. Aguarde e tente novamente." });
      }
      attempt = { count: 0, expires: now + attemptWindowMs };
      attempts.set(ip, attempt);
    }
    if (attempt.count >= 5) return res.status(429).json({ error: "Muitas tentativas. Aguarde 15 minutos." });
    const hash = createHash("sha256").update(code).digest("hex");
    if (!codeHashes.some(expected => equalHex(hash, expected))) {
      attempt.count += 1;
      return res.status(403).json({ error: "Código de compra inválido." });
    }

    attempts.delete(ip);
    const payload = `${now + sessionMs}.${randomBytes(16).toString("hex")}`;
    res.cookie(cookieName, `${payload}.${sign(payload)}`, {
      httpOnly: true, secure: Boolean(process.env.VERCEL), sameSite: "strict", path: "/api/temporary-access", maxAge: sessionMs,
    });
    return res.json({ active: true });
  });

  temporaryAccess.get("/", (req, res) => {
    const token = req.headers.cookie?.split(";").map(part => part.trim())
      .find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
    const match = token?.match(/^(\d{13}\.[a-f0-9]{32})\.([a-f0-9]{64})$/);
    if (!enabled || !match || Number(match[1].split(".")[0]) <= Date.now() || !equalHex(match[2], sign(match[1]))) {
      return res.status(401).json({ active: false });
    }
    return res.json({ active: true });
  });
  return temporaryAccess;
}
