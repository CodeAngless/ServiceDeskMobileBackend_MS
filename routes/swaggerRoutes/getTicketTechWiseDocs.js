/**
 * @swagger
 * /technician-wise:
 *   post:
 *     summary: Retrieve tickets assigned to a specific technician
 *     tags:
 *       - Get Ticket Technician Wise
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               technician:
 *                 type: string
 *                 description: Technician's login name
 *                 example: "tech_user123"
 *     responses:
 *       200:
 *         description: Tickets retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: integer
 *                 response:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       TicketID:
 *                         type: integer
 *                       TicketRef:
 *                         type: string
 *                       TechnicianName:
 *                         type: string
 *                       TicketStatus:
 *                         type: string
 *                       CreatedDate:
 *                         type: string
 *                         format: date-time
 *       400:
 *         description: Authorization Token Required
 *       401:
 *         description: Unauthorized - Invalid or expired token
 *       500:
 *         description: Internal server error
 */
