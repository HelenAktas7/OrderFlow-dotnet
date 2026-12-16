import { useCallback, useState, type FormEvent } from "react";
import { useAuth } from "../context/auth-context";
import { useEscapeKey } from "../hooks/useEscapeKey";

type AuthMode = "login" | "register";

type AuthModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = useCallback(() => {
    setErrorMessage("");
    onClose();
  }, [onClose]);

  useEscapeKey(isOpen, handleClose);

  if (!isOpen) {
    return null;
  }

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      if (mode === "login") {
        await login({ email: email.trim(), password });
      } else {
        await register({
          email: email.trim(),
          fullName: fullName.trim(),
          password,
        });
      }

      setEmail("");
      setFullName("");
      setPassword("");
      onClose();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "İşlem sırasında bir hata oluştu.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <section
        className="product-modal auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        <button
          className="modal-close"
          type="button"
          aria-label="Pencereyi kapat"
          onClick={handleClose}
        >
          ×
        </button>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "auth-tab active" : "auth-tab"}
            onClick={() => switchMode("login")}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={mode === "register" ? "auth-tab active" : "auth-tab"}
            onClick={() => switchMode("register")}
          >
            Üye Ol
          </button>
        </div>

        <h2 id="auth-modal-title">
          {mode === "login" ? "Hesabına giriş yap" : "Yeni hesap oluştur"}
        </h2>

        <form className="auth-form" onSubmit={(e) => void handleSubmit(e)}>
          {mode === "register" && (
            <label className="auth-field">
              <span>Ad Soyad</span>
              <input
                type="text"
                required
                minLength={2}
                placeholder="Örn. Ayşe Yılmaz"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>
          )}

          <label className="auth-field">
            <span>E-posta</span>
            <input
              type="email"
              required
              placeholder="ornek@orderflow.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="auth-field">
            <span>Şifre</span>
            <input
              type="password"
              required
              minLength={mode === "register" ? 6 : 1}
              placeholder={mode === "register" ? "En az 6 karakter" : "Şifreniz"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {errorMessage && (
            <p className="message error-message" role="alert">
              {errorMessage}
            </p>
          )}

          <button
            className="details-button auth-submit"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Gönderiliyor..."
              : mode === "login"
                ? "Giriş Yap"
                : "Üye Ol"}
          </button>
        </form>
      </section>
    </div>
  );
}