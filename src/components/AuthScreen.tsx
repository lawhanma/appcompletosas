import { BRAND_NAME, DEFAULT_AFFILIATE_NAME } from "../brand";
import React, { useState, useEffect, useRef } from "react";
import { ShopSellLogo } from "./ShopSellLogo";
import { internalDb, ALLOWED_CODES } from "../utils/internalDb";
import { supabase } from "../lib/supabase";
import { authErrorMessage } from "../utils/authError";
import { 
  Key, 
  Lock, 
  Mail, 
  User, 
  Phone,
  ShieldCheck, 
  AlertCircle, 
  ArrowRight, 
  Eye,
  EyeOff
} from "lucide-react";

interface AuthScreenProps {
  onLoginSuccess: (userEmail: string, code?: string, name?: string, phone?: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState(() => {
    if (supabase) return '';
    try {
      const savedProfile = localStorage.getItem("shopnext_profile_custom");
      if (savedProfile) {
        const p = JSON.parse(savedProfile);
        if (p.phone) return p.phone;
      }
      const session = internalDb.getActiveSession();
      if (session?.phone) return session.phone;
    } catch {}
    return "";
  });
  const [email, setEmail] = useState(() => {
    if (supabase) return '';
    try {
      const session = internalDb.getActiveSession();
      if (session?.userEmail) return session.userEmail;
      const users = internalDb.getAllUsers();
      if (users.length > 0) return users[users.length - 1].email;
    } catch {}
    return "";
  });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [purchaseCode, setPurchaseCode] = useState(() => {
    if (supabase) return '';
    try {
      const session = internalDb.getActiveSession();
      if (session?.purchaseCode) return session.purchaseCode;
    } catch {}
    return "";
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const submittingRef = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setErrorMessage("");
    setNotice("");
    setAlreadyRegistered(false);
    if (supabase) {
      if (isRegisterMode && !purchaseCode.trim()) {
        setErrorMessage('Digite o código de compra para criar sua conta.');
        return;
      }
      setIsLoading(true);
      submittingRef.current = true;
      try {
        const result = isRegisterMode
          ? await supabase.auth.signUp({email:email.trim(), password,
              options:{data:{full_name:name.trim(),phone:phone.trim(),purchase_code:purchaseCode.trim()},emailRedirectTo:window.location.origin}})
          : await supabase.auth.signInWithPassword({email:email.trim(),password});
        if (result.error) {
          setErrorMessage(authErrorMessage(result.error, isRegisterMode));
          setAlreadyRegistered(isRegisterMode && ['user_already_exists', 'email_exists'].includes(result.error.code || ''));
          return;
        }
        setPassword('');
        if (isRegisterMode && !result.data.session) setNotice('Confira seu e-mail e clique no link de confirmação. Depois, volte aqui para entrar.');
      } catch {setErrorMessage('Não foi possível conectar. Confira sua internet e tente novamente.');}
      finally {submittingRef.current = false;setIsLoading(false);}
      return;
    }

    const cleanCode = purchaseCode.trim();

    if (!cleanCode) {
      setErrorMessage("Por favor, digite o código de compra para liberar seu acesso.");
      return;
    }

    // Access allowed with authorized codes
    if (!ALLOWED_CODES.includes(cleanCode)) {
      setErrorMessage(
        "Código de compra inválido. Verifique o código recebido no seu e-mail de compra."
      );
      return;
    }

    if (!email.trim() || !password.trim()) {
      setErrorMessage("Por favor, preencha o e-mail e a senha.");
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      // Salva usuário, dados completos do lead e sessão no banco interno resiliente
      const finalName = name.trim() || (isRegisterMode ? "Novo Afiliado" : DEFAULT_AFFILIATE_NAME);
      const finalPhone = phone.trim();

      internalDb.saveUser({
        email: email.trim(),
        name: finalName,
        phone: finalPhone,
        purchaseCode: cleanCode
      });

      internalDb.saveSession({
        userEmail: email.trim(),
        purchaseCode: cleanCode,
        name: finalName,
        phone: finalPhone,
        authenticated: true
      });

      onLoginSuccess(email.trim(), cleanCode, finalName, finalPhone);
    }, 450);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 sm:p-6 text-slate-800 selection:bg-orange-100">
      <div className="w-full max-w-[400px]">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex justify-center mb-3">
            <ShopSellLogo size="lg" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight font-display">
            {isRegisterMode ? "Criar Conta de Acesso" : "Acesso à Plataforma"}
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
            Plataforma de inteligência e automação para afiliados e vendedores Shopee e TikTok Shop.
          </p>

          {/* Segmented Control: Entrar / Cadastrar */}
          <div className="mt-4 inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200/60 w-full max-w-xs text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(false);
                setErrorMessage("");
                setNotice("");
              }}
              className={`flex-1 py-1.5 rounded-md transition-colors cursor-pointer ${
                !isRegisterMode
                  ? "bg-white text-slate-900 font-semibold shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(true);
                setErrorMessage("");
                setNotice("");
              }}
              className={`flex-1 py-1.5 rounded-md transition-colors cursor-pointer ${
                isRegisterMode
                  ? "bg-white text-slate-900 font-semibold shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Cadastrar
            </button>
          </div>
        </div>

        {/* Card Form */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          {notice && <p role="status" className="p-3 bg-emerald-50 text-emerald-800 rounded-lg text-xs">{notice}</p>}
          {errorMessage && (
            <div role="alert" className="p-3 bg-rose-50 border border-rose-200/80 rounded-lg text-xs text-rose-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="leading-snug">{errorMessage}</span>
            </div>
          )}
          {isRegisterMode && alreadyRegistered && <button type="button" onClick={() => {
            setIsRegisterMode(false); setPassword(''); setErrorMessage(''); setAlreadyRegistered(false);
            setNotice('Seu e-mail foi mantido. Digite a senha criada no primeiro cadastro para entrar.');
          }} className="w-full rounded-lg bg-orange-50 border border-orange-200 p-3 text-sm font-semibold text-orange-700">Já tenho conta — entrar</button>}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isRegisterMode && (
              <>
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    Nome Completo / Razão Social:
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Digite seu nome completo"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#EE4D2D] focus:ring-1 focus:ring-[#EE4D2D]/20 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    WhatsApp / Telefone (com DDD):
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#EE4D2D] focus:ring-1 focus:ring-[#EE4D2D]/20 transition-colors"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                E-mail de Acesso:
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#EE4D2D] focus:ring-1 focus:ring-[#EE4D2D]/20 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                Senha:
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegisterMode ? "new-password" : "current-password"}
                  minLength={supabase && isRegisterMode ? 8 : undefined}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#EE4D2D] focus:ring-1 focus:ring-[#EE4D2D]/20 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>


            {/* License Code Section */}
            {(!supabase || isRegisterMode) && <div className="pt-1">
              <div className="p-3.5 bg-slate-50 border border-slate-200/90 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-[#EE4D2D]" />
                    <span>Código de Licença / Compra</span>
                  </label>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 font-medium">
                    Obrigatório
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 leading-snug">
                  Insira o código de compra da {BRAND_NAME} para liberar seu acesso.
                </p>

                <div className="mt-1">
                  <input
                    type="text"
                    required
                    value={purchaseCode}
                    onChange={(e) => {
                      setPurchaseCode(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    placeholder="DIGITE SEU CÓDIGO DE COMPRA"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono-code font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-sans placeholder:font-normal focus:outline-none focus:border-[#EE4D2D] focus:ring-1 focus:ring-[#EE4D2D]/20 text-center tracking-widest uppercase transition-colors"
                  />
                </div>
              </div>
            </div>}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-2.5 px-4 rounded-lg text-white font-medium text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 btn-primary transition-all"
            >
              {isLoading ? (
                <span>{supabase ? 'Conectando…' : 'Validando Código de Compra…'}</span>
              ) : (
                <>
                  <span>{isRegisterMode ? (supabase ? "Criar conta" : "Concluir Cadastro e Acessar") : `Acessar a ${BRAND_NAME}`}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 space-y-2.5 border-t border-slate-200 pt-4 text-center">
            <a href="/visitante" className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
              Entrar como visitante
            </a>
            <p className="text-sm text-slate-600">Ainda não tem um plano da {BRAND_NAME}?</p>
            <a
              href="https://oferta.shopsell.shop/"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-900 hover:bg-orange-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              Pegue seu acesso
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Security Footer Note */}
        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 text-center">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>{supabase ? 'Sua conta acompanha você em qualquer dispositivo' : 'Acesso com código de compra'}</span>
        </div>
      </div>
    </div>
  );
};
