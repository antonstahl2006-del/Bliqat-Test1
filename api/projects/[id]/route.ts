import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import {
  addTenantProjectInputs,
  createTenantProjectInvoiceBasis,
  getTenantProject,
  markTenantQuoteAsAccepted,
  markTenantQuoteAsSent,
  prepareTenantQuoteForSend,
  saveTenantProjectAnalysis,
  saveTenantProjectDescription,
  saveTenantProjectIntakeMode,
  saveTenantProjectClarifications,
  saveTenantProjectChangeOrders,
  saveTenantProjectUnderlagBundle,
  saveTenantProjectRecording,
  saveTenantProjectTranscript,
  saveTenantProjectInvoiceBasis,
  saveTenantProjectPossibleChanges,
  saveTenantProjectInvoiceDocument,
  saveTenantProjectNote,
  saveTenantProjectQuoteDraft,
  saveTenantProjectWorkOrder,
  saveTenantProjectWorkSteps,
  removeTenantProjectInput,
  updateTenantProjectQuoteStatus,
} from "@/services/projects/neon-project-service";
import { isValidProjectMutationRequest } from "@/services/projects/project-api-validation";
import type { Project } from "@/types/project";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  const { id } = await context.params;
  const result = await getTenantProject(tenantContextResult.data, id);
  return toServiceRouteResponse(result);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const body = await request.json();

    if (!isValidProjectMutationRequest(body)) {
      return toServiceRouteResponse(
        createServiceFailure(
          "VALIDATION_ERROR",
          "Projektuppdateringen hade ogiltigt innehåll."
        )
      );
    }

    const { id } = await context.params;

    switch (body.action) {
      case "saveAnalysis":
        return toServiceRouteResponse(
          await saveTenantProjectAnalysis(tenantContextResult.data, id, body.analysis)
        );
      case "saveWorkSteps":
        return toServiceRouteResponse(
          await saveTenantProjectWorkSteps(
            tenantContextResult.data,
            id,
            body.workSteps
          )
        );
      case "saveWorkOrder":
        return toServiceRouteResponse(
          await saveTenantProjectWorkOrder(
            tenantContextResult.data,
            id,
            body.workOrder,
          )
        );
      case "saveQuoteDraft":
        return toServiceRouteResponse(
          await saveTenantProjectQuoteDraft(
            tenantContextResult.data,
            id,
            body.quote
          )
        );
      case "prepareQuoteForSend":
        return toServiceRouteResponse(
          await prepareTenantQuoteForSend(
            tenantContextResult.data,
            id,
            body.quote
          )
        );
      case "saveProjectDescription":
        return toServiceRouteResponse(
          await saveTenantProjectDescription(
            tenantContextResult.data,
            id,
            body.description
          )
        );
      case "saveProjectIntakeMode":
        return toServiceRouteResponse(
          await saveTenantProjectIntakeMode(
            tenantContextResult.data,
            id,
            body.intakeMode,
          )
        );
      case "saveProjectNote":
        return toServiceRouteResponse(
          await saveTenantProjectNote(tenantContextResult.data, id, body.note)
        );
      case "saveProjectUnderlagBundle":
        return toServiceRouteResponse(
          await saveTenantProjectUnderlagBundle(
            tenantContextResult.data,
            id,
            body.underlagBundle,
            body.expectedUpdatedAt,
          )
        );
      case "saveProjectUnderlagRecording":
        return toServiceRouteResponse(
          await saveTenantProjectRecording(
            tenantContextResult.data,
            id,
            body.recording,
          )
        );
      case "saveProjectUnderlagTranscript":
        return toServiceRouteResponse(
          await saveTenantProjectTranscript(
            tenantContextResult.data,
            id,
            body.transcript,
          )
        );
      case "saveProjectClarifications":
        return toServiceRouteResponse(
          await saveTenantProjectClarifications(
            tenantContextResult.data,
            id,
            body.clarifications,
          )
        );
      case "saveProjectChangeOrders":
        return toServiceRouteResponse(
          await saveTenantProjectChangeOrders(
            tenantContextResult.data,
            id,
            body.changeOrders,
          )
        );
      case "saveProjectPossibleChanges":
        return toServiceRouteResponse(
          await saveTenantProjectPossibleChanges(
            tenantContextResult.data,
            id,
            body.possibleChanges,
          )
        );
      case "addInputs":
        return toServiceRouteResponse(
          await addTenantProjectInputs(tenantContextResult.data, id, body.inputs)
        );
      case "removeInput":
        return toServiceRouteResponse(
          await removeTenantProjectInput(tenantContextResult.data, id, body.inputId)
        );
      case "updateQuoteStatus":
        return toServiceRouteResponse(
          await updateTenantProjectQuoteStatus(
            tenantContextResult.data,
            id,
            body.status
          )
        );
      case "markQuoteAsSent":
        return toServiceRouteResponse<Project>(
          await markTenantQuoteAsSent(tenantContextResult.data, {
            projectId: id,
            recipientEmail: body.recipientEmail,
            subject: body.subject,
            body: body.body,
            ccEmail: body.ccEmail,
            sendCopyToCompany: body.sendCopyToCompany,
          })
        );
      case "markQuoteAsAccepted":
        return toServiceRouteResponse(
          await markTenantQuoteAsAccepted(tenantContextResult.data, id)
        );
      case "createInvoiceBasis":
        return toServiceRouteResponse(
          await createTenantProjectInvoiceBasis(tenantContextResult.data, id)
        );
      case "saveInvoiceDocument":
        return toServiceRouteResponse(
          await saveTenantProjectInvoiceDocument(
            tenantContextResult.data,
            id,
            body.invoice
          )
        );
      case "saveInvoiceBasis":
        return toServiceRouteResponse(
          await saveTenantProjectInvoiceBasis(
            tenantContextResult.data,
            id,
            body.invoiceBasis,
          )
        );
      default:
        return toServiceRouteResponse(
          createServiceFailure(
            "VALIDATION_ERROR",
            "Projektuppdateringen använde en okänd action."
          )
        );
    }
  } catch (error) {
    logServerError("projects.api.patch.invalid-payload", error, {
      path: request.url,
    });
    return toServiceRouteResponse(
      createServiceFailure(
        "VALIDATION_ERROR",
        "Det gick inte att tolka projektuppdateringen."
      )
    );
  }
}
