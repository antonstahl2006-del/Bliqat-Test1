import { NextResponse } from "next/server";
import { resolveAuthenticatedRequestContext } from "@/services/auth/server-auth-service";
import { renderInvoicePdf } from "@/services/invoices/invoice-pdf-service";
import { getInvoicePdfFileName, isInvoiceDocument } from "@/services/invoices/invoice-service";
import {
  logDomainFailure,
  logServerError,
  logServerInfo,
} from "@/services/observability/app-logger";
import { recordOperationTiming } from "@/services/observability/performance-metrics";

export const runtime = "nodejs";

function formatDurationMs(durationMs: number) {
  return Math.max(0, Math.round(durationMs * 100) / 100);
}

function getAuthErrorStatus(code: string) {
  return code === "TENANT_MISMATCH" ? 403 : 401;
}

export async function POST(request: Request) {
  const requestUrl = new URL(request.url);
  const pathname = requestUrl.pathname;
  const startedAt = performance.now();

  try {
    const contextResult = await resolveAuthenticatedRequestContext(request);

    if (!contextResult.ok) {
      const status = getAuthErrorStatus(contextResult.error.code);

      recordOperationTiming("api.invoicePdf", performance.now() - startedAt, false, {
        pathname,
        status,
      });
      logDomainFailure(
        "invoice-pdf.auth.rejected",
        contextResult.error.code,
        contextResult.error.message,
        {
          pathname,
        },
      );
      return NextResponse.json({ message: contextResult.error.message }, { status });
    }

    const body = await request.json();
    const invoice = body?.invoice;

    if (!isInvoiceDocument(invoice)) {
      recordOperationTiming("api.invoicePdf", performance.now() - startedAt, false, {
        pathname,
        status: 400,
      });
      logDomainFailure(
        "invoice-pdf.payload.rejected",
        "VALIDATION_ERROR",
        "Fakturan kunde inte tolkas innan PDF skapades.",
        {
          pathname,
        },
      );
      return NextResponse.json(
        { message: "Fakturan kunde inte tolkas innan PDF skapades." },
        { status: 400 },
      );
    }

    if (!invoice.company.id) {
      recordOperationTiming("api.invoicePdf", performance.now() - startedAt, false, {
        pathname,
        status: 400,
      });
      logDomainFailure(
        "invoice-pdf.payload.rejected",
        "MISSING_LINKAGE",
        "Fakturan saknar foretagskoppling och kan inte verifieras.",
        {
          pathname,
          invoiceNumber: invoice.invoiceNumber,
        },
      );
      return NextResponse.json(
        { message: "Fakturan saknar foretagskoppling och kan inte verifieras." },
        { status: 400 },
      );
    }

    if (invoice.company.id !== contextResult.data.companyPublicId) {
      recordOperationTiming("api.invoicePdf", performance.now() - startedAt, false, {
        pathname,
        status: 403,
      });
      logDomainFailure(
        "invoice-pdf.tenant-mismatch",
        "TENANT_MISMATCH",
        "Du saknar atkomst till det har foretagets fakturor.",
        {
          pathname,
          tenantId: contextResult.data.tenantId,
          companyId: contextResult.data.companyPublicId,
          invoiceCompanyId: invoice.company.id,
          invoiceNumber: invoice.invoiceNumber,
        },
      );
      return NextResponse.json(
        { message: "Du saknar atkomst till det har foretagets fakturor." },
        { status: 403 },
      );
    }

    if (!invoice.lines.length || invoice.totalInclVat <= 0 || invoice.subtotalExVat < 0) {
      recordOperationTiming("api.invoicePdf", performance.now() - startedAt, false, {
        pathname,
        status: 400,
      });
      logDomainFailure(
        "invoice-pdf.payload.rejected",
        "VALIDATION_ERROR",
        "Fakturan saknar giltiga rader eller totalsummor.",
        {
          pathname,
          invoiceNumber: invoice.invoiceNumber,
        },
      );
      return NextResponse.json(
        { message: "Fakturan saknar giltiga rader eller totalsummor." },
        { status: 400 },
      );
    }

    const pdf = Buffer.from(renderInvoicePdf(invoice));
    const durationMs = formatDurationMs(performance.now() - startedAt);
    recordOperationTiming("api.invoicePdf", durationMs, true, {
      pathname,
      status: 200,
    });
    logServerInfo("invoice-pdf.succeeded", {
      pathname,
      requestId: contextResult.data.requestId,
      tenantId: contextResult.data.tenantId,
      companyId: contextResult.data.companyPublicId,
      userId: contextResult.data.id,
      invoiceNumber: invoice.invoiceNumber,
      durationMs,
    });

    return new Response(pdf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${getInvoicePdfFileName(invoice)}"`,
        "Cache-Control": "no-store",
        "Server-Timing": `invoice_pdf;dur=${durationMs}`,
        "X-Bliqat-Latency-Ms": String(durationMs),
      },
    });
  } catch (error) {
    recordOperationTiming("api.invoicePdf", performance.now() - startedAt, false, {
      pathname,
      status: 500,
    });
    logServerError("invoice-pdf.failed", error, {
      pathname,
    });

    return NextResponse.json(
      { message: "Det gick inte att skapa faktura-PDF just nu." },
      { status: 500 },
    );
  }
}
