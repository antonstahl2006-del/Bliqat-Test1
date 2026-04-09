"use client";

import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { StatusNotice } from "@/components/ui/status-notice";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createProjectCase } from "@/services/projects/project-service";

type CustomerType = "privatperson" | "foretag";

type CreateProjectErrors = Partial<
  Record<
    | "customerName"
    | "projectTitle"
    | "streetAddress"
    | "postalCode"
    | "city"
    | "customerType"
    | "personalIdentityNumber"
    | "organizationNumber"
    | "phone"
    | "email",
    string
  >
>;

export default function NewQuotePage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [formValues, setFormValues] = useState({
    customerName: "",
    projectTitle: "",
    streetAddress: "",
    postalCode: "",
    city: "",
    customerType: "privatperson" as CustomerType,
    personalIdentityNumber: "",
    organizationNumber: "",
    phone: "",
    email: "",
  });
  const [errors, setErrors] = useState<CreateProjectErrors>({});
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [message, setMessage] = useState("");

  function handleChange(field: keyof typeof formValues) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      setFormValues((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: CreateProjectErrors = {};

    if (!formValues.customerName.trim()) {
      nextErrors.customerName = "Ange kundnamn.";
    }

    if (!formValues.projectTitle.trim()) {
      nextErrors.projectTitle = "Ange projekttitel.";
    }

    if (!formValues.streetAddress.trim()) {
      nextErrors.streetAddress = "Ange gatuadress.";
    }

    if (!formValues.postalCode.trim()) {
      nextErrors.postalCode = "Ange postnummer.";
    }

    if (!formValues.city.trim()) {
      nextErrors.city = "Ange postort.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setStatus("error");
      setMessage("Fyll i kunduppgifterna och projekttiteln för att gå vidare till underlaget.");
      return;
    }

    setStatus("loading");
    setMessage("Vi lägger upp kunden och skapar ärendet.");

    try {
      const result = await createProjectCase({
        customerName: formValues.customerName.trim(),
        title: formValues.projectTitle.trim(),
        streetAddress: formValues.streetAddress.trim(),
        postalCode: formValues.postalCode.trim(),
        city: formValues.city.trim(),
        customerType: formValues.customerType,
        personalIdentityNumber:
          formValues.customerType === "privatperson"
            ? formValues.personalIdentityNumber.trim() || undefined
            : undefined,
        organizationNumber:
          formValues.customerType === "foretag"
            ? formValues.organizationNumber.trim() || undefined
            : undefined,
        phone: formValues.phone.trim() || undefined,
        email: formValues.email.trim() || undefined,
      });

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      setStatus("success");
      setMessage("Kunden och ärendet är upplagda. Du väljer nu hur du vill lägga in underlaget för projektet.");
      startTransition(() => router.push(`/quotes/${result.data.id}/intake-choice`));
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Det gick inte att skapa ärendet just nu. Prova igen.");
    }
  }

  return (
    <PageContainer
      title="Lägg upp ny kund"
      description="Lägg upp kunden och namnge ärendet innan du går vidare till underlaget."
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
        <Card>
          <CardContent className="pt-5">
            <form className="space-y-6" id="create-project-form" onSubmit={handleSubmit} noValidate>
              {status !== "idle" ? (
                <StatusNotice tone={status === "success" ? "success" : status === "error" ? "error" : "info"}>
                  {message}
                </StatusNotice>
              ) : null}

              <div className="space-y-4">
                <FormField error={errors.customerName} htmlFor="customer-name" label="Kundnamn" required>
                  <Input
                    id="customer-name"
                    className="h-11"
                    value={formValues.customerName}
                    onChange={handleChange("customerName")}
                  />
                </FormField>

                <FormField
                  error={errors.projectTitle}
                  htmlFor="project-title"
                  label="Projekttitel"
                  required
                >
                  <Input
                    id="project-title"
                    className="h-11"
                    placeholder="Exempel: Badrumsrenovering"
                    value={formValues.projectTitle}
                    onChange={handleChange("projectTitle")}
                  />
                </FormField>

                <FormField label="Gatuadress" error={errors.streetAddress} htmlFor="street-address" required>
                  <Input
                    id="street-address"
                    className="h-11"
                    value={formValues.streetAddress}
                    onChange={handleChange("streetAddress")}
                  />
                </FormField>

                <div className="grid gap-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                  <FormField error={errors.postalCode} htmlFor="postal-code" label="Postnummer" required>
                    <Input
                      id="postal-code"
                      className="h-11"
                      value={formValues.postalCode}
                      onChange={handleChange("postalCode")}
                    />
                  </FormField>

                  <FormField error={errors.city} htmlFor="city" label="Postort" required>
                    <Input
                      id="city"
                      className="h-11"
                      value={formValues.city}
                      onChange={handleChange("city")}
                    />
                  </FormField>
                </div>

                <FormField label="Kundtyp">
                  <div aria-label="Kundtyp" className="w-full" role="radiogroup">
                    <TabsList className="inline-flex w-auto min-w-[260px]">
                      <TabsTrigger
                        active={formValues.customerType === "privatperson"}
                        aria-checked={formValues.customerType === "privatperson"}
                        role="radio"
                        onClick={() =>
                          setFormValues((current) => ({
                            ...current,
                            customerType: "privatperson",
                          }))
                        }
                      >
                        Privatperson
                      </TabsTrigger>
                      <TabsTrigger
                        active={formValues.customerType === "foretag"}
                        aria-checked={formValues.customerType === "foretag"}
                        role="radio"
                        onClick={() =>
                          setFormValues((current) => ({
                            ...current,
                            customerType: "foretag",
                          }))
                        }
                      >
                        Företag
                      </TabsTrigger>
                    </TabsList>
                  </div>
                </FormField>

                {formValues.customerType === "privatperson" ? (
                  <FormField
                    error={errors.personalIdentityNumber}
                    htmlFor="personal-identity-number"
                    label="Personnummer"
                    hint="Valfritt om du vill spara kundidentiteten direkt."
                  >
                    <Input
                      id="personal-identity-number"
                      className="h-11 md:max-w-[420px]"
                      inputMode="numeric"
                      value={formValues.personalIdentityNumber}
                      onChange={handleChange("personalIdentityNumber")}
                    />
                  </FormField>
                ) : (
                  <FormField
                    error={errors.organizationNumber}
                    htmlFor="organization-number"
                    label="Organisationsnummer"
                    hint="Valfritt om du vill spara företagsuppgiften direkt."
                  >
                    <Input
                      id="organization-number"
                      className="h-11 md:max-w-[420px]"
                      inputMode="numeric"
                      value={formValues.organizationNumber}
                      onChange={handleChange("organizationNumber")}
                    />
                  </FormField>
                )}
              </div>

              <section className="space-y-4 rounded-[1.5rem] border border-border/70 bg-white p-4 md:p-5">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#301d46]">Kontaktuppgifter (valfritt)</p>
                  <p className="text-sm leading-6 text-[#746985]">Bra att lägga till nu om du vill kunna nå kunden direkt från ärendet.</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <FormField htmlFor="phone" label="Telefonnummer">
                    <Input
                      id="phone"
                      className="h-11"
                      value={formValues.phone}
                      onChange={handleChange("phone")}
                    />
                  </FormField>

                  <FormField htmlFor="email" label="E-post">
                    <Input
                      id="email"
                      className="h-11"
                      type="email"
                      value={formValues.email}
                      onChange={handleChange("email")}
                    />
                  </FormField>
                </div>
              </section>

              <div className="flex justify-end border-t border-border/60 pt-2">
                <Button
                  type="submit"
                  disabled={status === "loading" || isPending}
                  loading={status === "loading" || isPending}
                  loadingText="Sparar..."
                >
                  Lägg upp kund och gå vidare
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Efter kunden</CardTitle>
            <CardDescription>När kunden är upplagd går du vidare till underlaget om jobbet.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#301d46]">Det riktiga jobbet börjar i nästa steg</p>
              <p className="text-sm leading-6 text-[#756a8b]">Där lägger du in underlag, bilder och anteckningar som analysen bygger på.</p>
            </div>
            <div className="rounded-[1.15rem] border border-border/60 bg-[var(--surface-1)] px-4 py-4">
              <p className="text-sm leading-6 text-[#756a8b]">
                Jobbbeskrivning, bilder och övrigt underlag hör hemma där. Först när det finns riktigt underlag kan Bliqat bygga en trygg analys och offert.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
