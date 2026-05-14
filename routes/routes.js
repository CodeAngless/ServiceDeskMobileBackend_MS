import { Router } from "express";
import { body } from "express-validator";
import { dashLogin, createUser, findTicketById } from '../commonHelpers/validations.js';
import controller from '../controllers/dashLoginController.js';
import authMiddleware from '../middleware/auth.middleware.js';
import rateLimiter from "../middleware/rateLimit.middleware.js";
import * as licenseController from '../controllers/license.controller.js';
import * as logController from '../controllers/log.controller.js';
import authController from '../controllers/auth.controller.js';
import { loginValidator } from "../commonHelpers/auth.validator.js";
import sourceMiddleware from "../middleware/source.middleware.js";

import {
  createTicket,
  getTicketList,
  getTicketDetail,
  approveRejectTicket,
  addTicketNote,
  getDashboardStats,
  getMyTickets,
  getPendingApprovals,
  autoApproveRejectTicket,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getTicketTechnicianWise,
  getDynamicFieldsFromDb,
  getFormSchema,
  getTicketFormFields,
  getAvailableTickets,
  pickTicket,
} from "../controllers/ticket.controller.js";
import { checkRole, TECHNICIAN_ROLES, APPROVER_ROLES } from "../middleware/role.middleware.js";
import adminController from "../controllers/admin.controller.js";

import {
  createTicketValidation,
  getTicketListValidation,
  getTicketDetailValidation,
  approvalValidation,
  technicianWiseTicketValidation,
} from "../middleware/ticket.validation.js";

const routes = Router({ strict: true });

// ─── Public ───────────────────────────────────────────────────────────────────
routes.post('/dashLogin',        rateLimiter, loginValidator, authController.login);
routes.post('/auth/login',       rateLimiter, loginValidator, authController.login);
routes.post('/auth/verify-otp',  authController.verifyOtp);
routes.post('/auth/resend-otp',  authController.resendOtp);   // body: { userId, email, userName, purpose }
routes.post('/auth/logout',      authMiddleware, authController.logout);
routes.get( '/auth/session',     authMiddleware, authController.sessionCheck);

// ─── Dashboard & aggregated stats ─────────────────────────────────────────────
// NOTE: static sub-paths must be registered BEFORE /:ticketRef
routes.get('/tickets/dashboard-stats', authMiddleware, getDashboardStats);
routes.get('/tickets/my',              authMiddleware, getMyTickets);
routes.get('/tickets/pending-approval',authMiddleware, getPendingApprovals);

// ─── Technician-only routes ───────────────────────────────────────────────────
routes.get( '/tickets/available',           authMiddleware, checkRole(...TECHNICIAN_ROLES), getAvailableTickets);
routes.post('/tickets/:ticketRef/pick',     authMiddleware, checkRole(...TECHNICIAN_ROLES), pickTicket);

// Legacy URL aliases used directly by DashboardScreen / ApprovalsScreen
routes.get('/dashboardStats',          authMiddleware, getDashboardStats);
routes.get('/getMyTickets',            authMiddleware, getMyTickets);
routes.get('/getPendingApprovals',     authMiddleware, getPendingApprovals);

// ─── Ticket Module ────────────────────────────────────────────────────────────
routes.post(
  '/tickets',
  authMiddleware,
  createTicketValidation,
  createTicket
);

routes.get(
  '/tickets',
  authMiddleware,
  getTicketListValidation,
  getTicketList
);

routes.get(
  '/tickets/:ticketRef',
  authMiddleware,
  getTicketDetailValidation,
  getTicketDetail
);

routes.post(
  '/tickets/:ticketRef/approval',
  authMiddleware,
  approvalValidation,
  approveRejectTicket
);

// Mobile auto-approval (derives level from user email, no approverLevel needed)
routes.post('/tickets/:ticketRef/approve', authMiddleware, autoApproveRejectTicket);
routes.post('/approveTicket/:ticketRef',   authMiddleware, autoApproveRejectTicket);

// Add a note / progress update to a ticket
routes.post('/tickets/:ticketRef/notes',   authMiddleware, addTicketNote);

// ─── Notifications (stubs — real push notifications TBD) ─────────────────────
routes.get('/notifications',           authMiddleware, getNotifications);
routes.put('/notifications/read-all',  authMiddleware, markAllNotificationsRead);
routes.put('/notifications/:id/read',  authMiddleware, markNotificationRead);

// ─── Existing ticket routes (kept) ────────────────────────────────────────────
routes.post('/technician-wise',       authMiddleware, technicianWiseTicketValidation, getTicketTechnicianWise);
routes.get( '/ticket/fields',          authMiddleware, getTicketFormFields);
routes.get( '/getDynamicFieldsFromDb', authMiddleware, getDynamicFieldsFromDb);
routes.get( '/schema/:orgId',          authMiddleware, getFormSchema);

// ─── Legacy routes (dashLoginController) ─────────────────────────────────────
routes.post('/creatTicket',           authMiddleware,                  controller.createTicket);
routes.post('/findTicketById',        authMiddleware, findTicketById,  controller.findTicketById);
routes.post('/createUser',            authMiddleware, createUser,      controller.createUser);
routes.get( '/getOrganization',       authMiddleware,                  controller.getOrganisation);
routes.post('/getRequestType',        authMiddleware,                  controller.getRequestType);
routes.post('/getFirstCategoryList',  authMiddleware,                  controller.getFirstCategoryList);
routes.post('/getSecondCategoryList', authMiddleware,                  controller.getSecondCategoryList);
routes.get( '/getAllLocation',        authMiddleware,                  controller.getAllLocation);
routes.get( '/getAllDepartments',     authMiddleware,                  controller.getAllDepartments);

// ─── Admin routes (MobileAdmin role only) ─────────────────────────────────────
const MOBILE_ADMIN_ROLES = ['MobileAdmin', 'Admin'];
routes.get( '/admin/users',                 authMiddleware, checkRole(...MOBILE_ADMIN_ROLES), adminController.listUsers);
routes.post('/admin/users/:userId/block',   authMiddleware, checkRole(...MOBILE_ADMIN_ROLES), adminController.blockUser);
routes.post('/admin/users/:userId/unblock', authMiddleware, checkRole(...MOBILE_ADMIN_ROLES), adminController.unblockUser);

// ─── Protected + source-gated ─────────────────────────────────────────────────
routes.post('/license',  authMiddleware, sourceMiddleware, rateLimiter, licenseController.create);
routes.get( '/licenses', authMiddleware,                               licenseController.getAll);
routes.get( '/logs',     authMiddleware,                               logController.getLogs);

export default routes;
