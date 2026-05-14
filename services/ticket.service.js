import {
  reserveTicketNumber,
  confirmTicketNumber,
  createTicketRepo,
  getTicketListRepo,
  getTicketDetailRepo,
  approveRejectTicketRepo,
  getDashboardStatsRepo,
  getMyTicketsRepo,
  getPendingApprovalsRepo,
  autoApproveTicketRepo,
  getTicketsByTechnicianRepo,
  getDynamicFields,
  getTicketFormFieldsRepo,
  saveCustomFieldsRepo,
  getAvailableTicketsRepo,
  pickTicketRepo,
} from "../db/ticket.repository.js";
import ApiError from "../utils/ApiError.js";

// ─── Create Ticket ─────────────────────────────────────────────────────────────
// body.customFields: [{ fieldName, fieldValue }] — saved after the ticket is created
// Matches .NET MakeTicket() → UpdateCreatedCustomField() sequence.

export const createTicketService = async (body) => {
  const { ticketRef, newID } = await reserveTicketNumber(body.deskref, body.organizationFK);

  const output = await createTicketRepo(body, ticketRef);

  if (output.Error === "Exists") {
    throw new ApiError(409, "Ticket already exists.");
  }

  await confirmTicketNumber(body.deskref, body.organizationFK, newID);

  // Save custom fields post-creation (mirrors UpdateCreatedCustomField in .NET)
  if (body.customFields?.length) {
    await saveCustomFieldsRepo({
      ticketNo:     ticketRef,
      orgId:        body.organizationFK,
      customFields: body.customFields,
    });
  }

  return { ticketRef, output };
};

// ─── Ticket Form Fields ────────────────────────────────────────────────────────
// Returns default field metadata + custom fields from SD_spSDCustomField_View
// + priority/severity options. Used by GET /ticket/fields.

export const getTicketFormFieldsService = async ({ deskRef, orgId }) => {
  if (!orgId) throw new ApiError(400, "orgId is required.");

  const dbData = await getTicketFormFieldsRepo({ deskRef, orgId });

  // Standard field definitions — options sourced from DB via parallel fetch above
  const requestTypeOptions = dbData.requestTypes.length
    ? dbData.requestTypes
    : [
        { label: "Incident",        value: "Incident" },
        { label: "Service Request", value: "Service Request" },
        { label: "Change Request",  value: "Change Request" },
        { label: "Problem",         value: "Problem" },
      ];

  const defaultFields = [
    {
      id: "deskRef", label: "Request Type", type: "dropdown", required: true, autoFill: false,
      options: requestTypeOptions,
    },
    { id: "submitterId",    label: "Employee ID",     type: "text",     required: false, autoFill: true, readOnly: true },
    { id: "submitterName",  label: "Submitter Name",  type: "text",     required: true,  autoFill: true },
    { id: "submitterEmail", label: "Submitter Email", type: "email",    required: true,  autoFill: true, pattern: "^[^@]+@[^@]+\\.[^@]+$" },
    { id: "submitterPhone", label: "Contact Number",  type: "phone",    required: false, autoFill: true, maxLength: 10 },
    { id: "ticketSummary",  label: "Issue Title",     type: "text",     required: true,  maxLength: 500 },
    { id: "sdPriorityFK",   label: "Priority",        type: "dropdown", required: true,  options: dbData.priorities },
    { id: "sdSeverityFK",   label: "Severity",        type: "dropdown", required: true,  options: dbData.severities },
    { id: "location",       label: "Location",        type: "dropdown", required: true,  options: dbData.locations },
    { id: "department",     label: "Department",      type: "dropdown", required: true,  options: dbData.departments },
    { id: "sdCategoryRef",  label: "Category",        type: "dropdown", required: true,  options: dbData.categories },
    { id: "ticketDesc",     label: "Issue in Detail", type: "multiline",required: true,  maxLength: 2000 },
  ];

  return {
    defaultFields,
    customTextFields: dbData.customTextFields,
    customDdlFields:  dbData.customDdlFields,
  };
};

// ─── Get Ticket List ───────────────────────────────────────────────────────────

export const getTicketListService = async ({ orgId, status, desk, submitterName, page, limit }) => {
  if (!orgId) throw new ApiError(400, "orgId is required.");
  return getTicketListRepo({ orgId, status, desk, submitterName, page, limit });
};

// ─── Get Ticket Detail ─────────────────────────────────────────────────────────

export const getTicketDetailService = async ({ ticketRef, orgId }) => {
  if (!ticketRef) throw new ApiError(400, "ticketRef is required.");
  if (!orgId)     throw new ApiError(400, "orgId is required.");

  const result = await getTicketDetailRepo({ ticketRef, orgId });

  if (!result) throw new ApiError(404, `Ticket ${ticketRef} not found.`);
  return result;
};

// ─── Approve / Reject Ticket ───────────────────────────────────────────────────

export const approveRejectTicketService = async ({
  ticketRef,
  orgId,
  approverLevel,
  action,
  remarks,
  approverName,
}) => {
  if (!["approve", "reject"].includes(action)) {
    throw new ApiError(400, 'action must be "approve" or "reject".');
  }
  const validLevels = ["L1", "L2", "L3", "L4", "L5"];
  if (!validLevels.includes(approverLevel)) {
    throw new ApiError(400, `approverLevel must be one of: ${validLevels.join(", ")}.`);
  }

  return approveRejectTicketRepo({ ticketRef, orgId, approverLevel, action, remarks, approverName });
};

// ─── Dashboard Stats ───────────────────────────────────────────────────────────

export const getDashboardStatsService = async ({ orgId, user }) => {
  if (!orgId) throw new ApiError(400, "orgId is required.");
  return getDashboardStatsRepo({ orgId, user });
};

// ─── My Tickets ────────────────────────────────────────────────────────────────

export const getMyTicketsService = async ({ orgId, user, page, limit, status, search, mine }) => {
  if (!orgId) throw new ApiError(400, "orgId is required.");
  return getMyTicketsRepo({ orgId, user, page, limit, status, search, mine });
};

// ─── Pending Approvals ─────────────────────────────────────────────────────────

export const getPendingApprovalsService = async ({ user, orgId, limit }) => {
  if (!user?.email) throw new ApiError(401, "User email required.");
  return getPendingApprovalsRepo({ userEmail: user.email, orgId, limit });
};

// ─── Auto Approve/Reject ───────────────────────────────────────────────────────

export const autoApproveRejectTicketService = async ({ ticketRef, orgId, action, remarks, user }) => {
  if (!["approve", "reject"].includes(action)) {
    throw new ApiError(400, 'action must be "approve" or "reject".');
  }
  return autoApproveTicketRepo({
    ticketRef,
    orgId,
    userEmail:    user?.email    ?? "",
    approverName: user?.username ?? user?.email ?? "Approver",
    action,
    remarks,
  });
};

// ─── Technician-wise (existing) ────────────────────────────────────────────────

export const getTicketsByTechnicianService = async ({ technician, page, limit }) => {
  return getTicketsByTechnicianRepo({ technician, page, limit });
};

// ─── Dynamic Fields (existing) ─────────────────────────────────────────────────

export const getDynamicFieldsFromDb2 = async () => {
  return getDynamicFields();
};

// ─── Available Tickets (Technician) ───────────────────────────────────────────

export const getAvailableTicketsService = async ({ orgId, page = 1, limit = 10, search }) => {
  if (!orgId) throw new ApiError(400, 'orgId is required.');
  return getAvailableTicketsRepo({ orgId, page, limit, search: search || null });
};

// ─── Pick Ticket (Technician) ──────────────────────────────────────────────────

export const pickTicketService = async ({ ticketRef, user }) => {
  if (!ticketRef)    throw new ApiError(400, 'ticketRef is required.');
  if (!user?.userId) throw new ApiError(401, 'Authenticated technician required.');
  if (!user?.orgId)  throw new ApiError(400, 'orgId missing from token.');

  try {
    return await pickTicketRepo({
      ticketRef,
      userId: user.userId,
      orgId:  user.orgId,
    });
  } catch (err) {
    // Re-throw domain errors as 4xx
    const msg = err.message || '';
    if (msg.includes('not found'))         throw new ApiError(404, msg);
    if (msg.includes('already assigned'))  throw new ApiError(409, msg);
    if (msg.includes('pending approval'))  throw new ApiError(403, msg);
    if (msg.includes('already closed'))    throw new ApiError(409, msg);
    throw err;
  }
};
