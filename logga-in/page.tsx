"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BliqatLogoMark } from "@/components/auth/bliqat-logo-mark";
import { LoginFormCard } from "@/components/auth/login-form-card";
import { LoginShell } from "@/components/auth/login-shell";
import { Card, CardContent } from "@/components/ui/card";
import { authService } from "@/services/auth/auth-service";

type LoginFormValues = {
  email: string;
  password: string;
};

type LoginErrors = Partial<Record<keyof LoginFormValues, string>>;

function LoginPageFallback() {
  return (
    <LoginShell>
      <Card className="auth-card w-full rounded-[32px] border border-white/75 bg-white/95 shadow-[0_32px_80px_-42px_rgba(58,36,92,0.34)] backdrop-blur-sm">
        <CardContent className="px-5 py-7 sm:px-8 sm:py-8">
          <div className="space-y-4 text-center">
            <div className="flex flex-col items-center gap-3">
              <BliqatLogoMark />
              <p className="text-[1.95rem] font-semibold tracking-[-0.05em] text-[#231633]">
                Välkommen till Bliqat
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </LoginShell>
  );
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formValues, setFormValues] = useState<LoginFormValues>({ email: "", password: "" });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [message, setMessage] = useState<string>("");
  const [supportMessage, setSupportMessage] = useState("");

  const nextPath = useMemo(() => searchParams.get("next") || "/dashboard", [searchParams]);

  function navigateToNextPath(path: string, replace = false) {
    if (typeof window !== "undefined") {
      if (replace) {
        window.location.replace(path);
        return;
      }

      window.location.assign(path);
      return;
    }

    if (replace) {
      router.replace(path);
      return;
    }

    router.push(path);
  }

  useEffect(() => {
    async function initializeAuthPage() {
      if (searchParams.get("logout") === "1") {
        await authService.logout();
        setStatus("success");
        setMessage("Du är nu utloggad.");
        return;
      }

      const sessionResult = await authService.getCurrentSession();

      if (sessionResult.ok && sessionResult.data) {
        navigateToNextPath(nextPath, true);
      }
    }

    void initializeAuthPage();
  }, [nextPath, router, searchParams]);

  function handleChange(field: keyof LoginFormValues) {
    return (value: string) => {
      setFormValues((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: LoginErrors = {};

    if (!formValues.email.trim()) {
      nextErrors.email = "Fyll i din e-postadress.";
    }

    if (!formValues.password.trim()) {
      nextErrors.password = "Fyll i ditt lösenord.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setStatus("error");
      setMessage("Fyll i de obligatoriska fälten för att logga in.");
      return;
    }

    setStatus("loading");
    setMessage("Vi loggar in dig och öppnar din arbetsyta.");
    setSupportMessage("");

    const result = await authService.login(formValues);

    if (!result.ok) {
      setStatus("error");
      setMessage(result.error.message);
      return;
    }

    setStatus("success");
    setMessage("Inloggningen lyckades. Du skickas vidare till översikten.");
    navigateToNextPath(nextPath);
  }

  return (
    <LoginShell>
      <LoginFormCard
        email={formValues.email}
        password={formValues.password}
        emailError={errors.email}
        passwordError={errors.password}
        status={status}
        message={message}
        supportMessage={supportMessage}
        isSubmitting={status === "loading"}
        onEmailChange={handleChange("email")}
        onPasswordChange={handleChange("password")}
        onSubmit={handleSubmit}
        onHelpRequest={() =>
          setSupportMessage("Behöver du hjälp att logga in? Kontakta Bliqat så hjälper vi dig vidare.")
        }
      />
    </LoginShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}
