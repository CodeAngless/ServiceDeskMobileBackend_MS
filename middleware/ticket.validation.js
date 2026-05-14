import { body, query, param } from "express-validator";
import { validationResult } from "express-validator";

// ─── Shared helper ─────────────────────────────────────────────────────────────

export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors:  errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// ─── Create Ticket ─────────────────────────────────────────────────────────────

export const createTicketValidation = [
  body("deskref")
    .notEmpty().withMessage("deskref is required."),
  body("organizationFK")
    .notEmpty().withMessage("organizationFK is required.")
    .isNumeric().withMessage("organizationFK must be a number."),
  body("ticketSummary")
    .notEmpty().withMessage("ticketSummary is required.")
    .isLength({ max: 256 }).withMessage("ticketSummary max 256 characters."),
  body("submitterName")
    .notEmpty().withMessage("submitterName is required."),
  body("submitterEmail")
    .notEmpty().withMessage("submitterEmail is required.")
    .isEmail().withMessage("submitterEmail must be a valid email."),
  body("sdPriorityFK")
    .notEmpty().withMessage("sdPriorityFK is required.")
    .isNumeric().withMessage("sdPriorityFK must be a number."),
  body("sdSeverityFK")
    .notEmpty().withMessage("sdSeverityFK is required.")
    .isNumeric().withMessage("sdSeverityFK must be a number."),
  body("sdCategoryRef")
    .notEmpty().withMessage("sdCategoryRef is required."),
  // orgServDeskDefnFK is optional from mobile (desk templates are web-only)
  body("orgServDeskDefnFK")
    .optional({ nullable: true })
    .isNumeric().withMessage("orgServDeskDefnFK must be a number."),
  body("expectedDueDate")
    .optional()
    .isISO8601().withMessage("expectedDueDate must be a valid ISO date."),
  handleValidationErrors,
];

// ─── Get Ticket List ───────────────────────────────────────────────────────────

export const getTicketListValidation = [
  query("orgId")
    .notEmpty().withMessage("orgId query param is required."),
  query("page")
    .optional()
    .isInt({ min: 1 }).withMessage("page must be a positive integer."),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage("limit must be between 1 and 100."),
  query("status")
    .optional()
    .isIn(["Open", "WIP", "Hold", "Resolved", "Closed"])
    .withMessage("status must be one of: Open, WIP, Hold, Resolved, Closed."),
  handleValidationErrors,
];

// ─── Get Ticket Detail ─────────────────────────────────────────────────────────

export const getTicketDetailValidation = [
  param("ticketRef")
    .notEmpty().withMessage("ticketRef param is required."),
  query("orgId")
    .notEmpty().withMessage("orgId query param is required."),
  handleValidationErrors,
];

// ─── Approve / Reject ──────────────────────────────────────────────────────────

export const approvalValidation = [
  param("ticketRef")
    .notEmpty().withMessage("ticketRef param is required."),
  body("orgId")
    .notEmpty().withMessage("orgId is required."),
  body("approverLevel")
    .notEmpty().withMessage("approverLevel is required.")
    .isIn(["L1", "L2", "L3", "L4", "L5"])
    .withMessage("approverLevel must be one of: L1, L2, L3, L4, L5."),
  body("action")
    .notEmpty().withMessage("action is required.")
    .isIn(["approve", "reject"])
    .withMessage('action must be "approve" or "reject".'),
  body("remarks")
    .optional()
    .isLength({ max: 500 }).withMessage("remarks max 500 characters."),
  handleValidationErrors,
];

// ─── Technician-wise (existing) ────────────────────────────────────────────────

export const technicianWiseTicketValidation = (req, res, next) => {
  const { technician } = req.body;
  if (!technician || technician.trim() === "") {
    return res.status(400).json({ success: false, message: "Technician name is required." });
  }
  next();
};
