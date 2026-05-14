import {
  createTicketService,
  getTicketListService,
  getTicketDetailService,
  approveRejectTicketService,
  getDashboardStatsService,
  getMyTicketsService,
  getPendingApprovalsService,
  autoApproveRejectTicketService,
  getTicketsByTechnicianService,
  getDynamicFieldsFromDb2,
  getTicketFormFieldsService,
} from "../services/ticket.service.js";
import { poolPromise, sql } from "../config/dbConnections.js";

// ─── POST /tickets ─────────────────────────────────────────────────────────────

export const createTicket = async (req, res, next) => {
  try {
    const result = await createTicketService(req.body);
    return res.status(201).json({
      success: true,
      message: "Ticket created successfully.",
      ticketRef: result.ticketRef,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /tickets ──────────────────────────────────────────────────────────────

export const getTicketList = async (req, res, next) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 10;

    const result = await getTicketListService({
      orgId:         req.query.orgId,
      status:        req.query.status        || null,
      desk:          req.query.desk          || null,
      submitterName: req.query.submitterName || null,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      page,
      limit,
      total: result.total,
      data:  result.data,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /tickets/:ticketRef ───────────────────────────────────────────────────

export const getTicketDetail = async (req, res, next) => {
  try {
    const { ticketRef } = req.params;
    const { orgId }     = req.query;

    const result = await getTicketDetailService({ ticketRef, orgId });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// ─── POST /tickets/:ticketRef/approval ────────────────────────────────────────

export const approveRejectTicket = async (req, res, next) => {
  try {
    const { ticketRef }   = req.params;
    const { orgId, approverLevel, action, remarks } = req.body;
    const approverName = req.user?.username ?? approverLevel;

    const result = await approveRejectTicketService({
      ticketRef,
      orgId,
      approverLevel,
      action,
      remarks,
      approverName,
    });

    return res.status(200).json({
      success: true,
      message: `Ticket ${result.ticketRef} ${result.action.toLowerCase()} by ${approverName}.`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /tickets/dashboard-stats  (alias: /dashboardStats) ──────────────────

export const getDashboardStats = async (req, res, next) => {
  try {
    const orgId = req.query.orgId ?? req.user?.orgId;
    const result = await getDashboardStatsService({ orgId, user: req.user });
    return res.status(200).json({ success: true, data: result.stats, ...result });
  } catch (err) {
    next(err);
  }
};

// ─── GET /tickets/my  (alias: /getMyTickets) ──────────────────────────────────

export const getMyTickets = async (req, res, next) => {
  try {
    const orgId  = req.query.orgId ?? req.user?.orgId;
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 10;
    const status = req.query.status  || null;
    const search = req.query.search  || null;
    // mine=true forces submitter-only view even for managers (MY_TICKETS chip)
    const mine   = req.query.mine === 'true';

    const result = await getMyTicketsService({ orgId, user: req.user, page, limit, status, search, mine });
    return res.status(200).json({
      success: true,
      page, limit,
      total: result.total,
      data:  result.data,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /tickets/pending-approval  (alias: /getPendingApprovals) ─────────────

export const getPendingApprovals = async (req, res, next) => {
  try {
    const orgId = req.query.orgId ?? req.user?.orgId;
    const limit = req.query.limit  || null;
    const result = await getPendingApprovalsService({ user: req.user, orgId, limit });
    return res.status(200).json({ success: true, total: result.total, data: result.data });
  } catch (err) {
    next(err);
  }
};

// ─── POST /approveTicket/:ticketRef  (auto-derive level, used by mobile ApprovalsScreen) ──

export const autoApproveRejectTicket = async (req, res, next) => {
  try {
    const { ticketRef }        = req.params;
    const { action, remarks }  = req.body;
    const orgId                = req.body.orgId ?? req.user?.orgId;

    const result = await autoApproveRejectTicketService({
      ticketRef, orgId, action, remarks, user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: `Ticket ${result.ticketRef} ${result.action.toLowerCase()} at ${result.approverLevel}.`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// ─── POST /tickets/:ticketRef/notes ──────────────────────────────────────────

export const addTicketNote = async (req, res, next) => {
  try {
    const { ticketRef }     = req.params;
    const { note, orgId: bodyOrgId } = req.body;
    const orgId    = bodyOrgId ?? req.user?.orgId;
    const addedBy  = req.user?.username ?? req.user?.email ?? 'User';

    if (!note?.trim()) {
      return res.status(400).json({ success: false, message: 'note is required.' });
    }

    const pool = await poolPromise;
    await pool.request()
      .input("Ticketref",      sql.VarChar,  ticketRef)
      .input("organizationFK", sql.NVarChar, String(orgId ?? ''))
      .input("NoteDesc",       sql.NVarChar, note.trim())
      .input("EdityBy",        sql.VarChar,  addedBy)
      .input("Option",         sql.VarChar,  "AddNotes")
      .execute("SD_spAddTicketNotes");

    return res.status(201).json({ success: true, message: 'Note added successfully.' });
  } catch (err) {
    next(err);
  }
};

// ─── Notification stubs ────────────────────────────────────────────────────────

export const getNotifications = async (req, res) => {
  return res.status(200).json({ success: true, total: 0, data: [] });
};

export const markNotificationRead = async (req, res) => {
  return res.status(200).json({ success: true });
};

export const markAllNotificationsRead = async (req, res) => {
  return res.status(200).json({ success: true });
};

// ─── POST /technician-wise (existing) ─────────────────────────────────────────

export const getTicketTechnicianWise = async (req, res, next) => {
  try {
    const { technician } = req.body;
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 10;

    const result = await getTicketsByTechnicianService({ technician, page, limit });

    return res.status(200).json({
      success: true,
      total: result.total,
      page,
      limit,
      data: result.data,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /ticket/fields ────────────────────────────────────────────────────────
// Returns standard field metadata + custom fields from SD_spSDCustomField_View.
// Query params: deskRef (optional, default 'Incident'), orgId (optional, falls back to JWT)

export const getTicketFormFields = async (req, res, next) => {
  try {
    const deskRef = req.query.deskRef || "Incident";
    const orgId   = req.query.orgId   ?? req.user?.orgId;

    const data = await getTicketFormFieldsService({ deskRef, orgId });

    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// ─── GET /getDynamicFieldsFromDb (existing) ────────────────────────────────────

export const getDynamicFieldsFromDb = async (req, res, next) => {
  try {
    const result = await getDynamicFieldsFromDb2();
    return res.status(200).json({ success: true, data: result.data });
  } catch (err) {
    next(err);
  }
};

// ─── GET /schema/:orgId (existing) ────────────────────────────────────────────

export const getFormSchema = async (req, res, next) => {
  try {
    const { orgId } = req.params;
    const pool      = await poolPromise;

    const result = await pool.request()
      .input("Org_ID", sql.VarChar, orgId)
      .execute("sp_GetFormSchemaByOrgId");

    if (!result.recordset.length) {
      return res.status(404).json({ success: false, message: "No form schema found." });
    }

    const rawJson = Object.values(result.recordset[0])[0];
    if (!rawJson) {
      return res.status(404).json({ success: false, message: "Schema is empty." });
    }

    return res.status(200).json({ success: true, data: JSON.parse(rawJson) });
  } catch (err) {
    next(err);
  }
};

// ─── GET /tickets/available ────────────────────────────────────────────────────
// Technician-only: unassigned tickets ready to be picked

export const getAvailableTickets = async (req, res, next) => {
  try {
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 10;
    const { getAvailableTicketsService } = await import('../services/ticket.service.js');

    const result = await getAvailableTicketsService({
      orgId:  req.query.orgId || req.user.orgId,
      page,
      limit,
      search: req.query.search || null,
    });

    return res.status(200).json({
      success: true,
      page,
      limit,
      total: result.total,
      data:  result.data,
    });
  } catch (err) {
    next(err);
  }
};

// ─── POST /tickets/:ticketRef/pick ─────────────────────────────────────────────
// Technician assigns ticket to self → status becomes WIP

export const pickTicket = async (req, res, next) => {
  try {
    const { pickTicketService } = await import('../services/ticket.service.js');

    const result = await pickTicketService({
      ticketRef: req.params.ticketRef,
      user:      req.user,
    });

    return res.status(200).json({
      success:    true,
      message:    'Ticket picked successfully.',
      ticketRef:  result.ticketRef,
      assignedTo: result.assignedTo,
    });
  } catch (err) {
    next(err);
  }
};
