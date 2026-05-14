/**
 * @swagger
 * /getOrganization:
 *   get:
 *     summary: Retrieve the list of organizations
 *     tags:
 *       - Get Organization
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of organizations retrieved successfully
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
 *                       Org_ID:
 *                         type: integer
 *                       Org_Name:
 *                         type: string
 *                       Org_Description:
 *                         type: string
 *                       Org_Location:
 *                         type: string
 *                       Org_Status:
 *                         type: string
 *       400:
 *         description: Authorization Token Required
 *       401:
 *         description: Unauthorized - Invalid or expired token
 *       500:
 *         description: Internal server error
 */
