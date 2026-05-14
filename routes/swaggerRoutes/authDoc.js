/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication APIs
 */

/**
 * @swagger
 * /dashLogin:
 *   post:
 *     summary: User login
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               user:
 *                 type: string
 *                 example: "TestUser2"
 *               password:
 *                 type: string
 *                 example: "123456789"
 *     responses:
 *       200:
 *         description: Successful login
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   example: "200"
 *                 response:
 *                   example: "Login Successfull!!"
 *                 access_token:
 *                   type: string
 *                   example: "eyJhbgGcioiJUzINIsmaRs6cCI....."
 *                 details: 
 *                    type: object
 *                    properties:
 *                      Username:
 *                        example: "Nitin Kudesia"
 *                      LoginName:
 *                        example: "TestUser2"
 *                      SDRole:
 *                        example: "Master"
 *                      UserID:
 *                        example: "129399999"
 *                      UserScope:
 *                        example: "896976904"
 *                      UserType:
 *                        example: null
 *                      UserRole: 
 *                        example: "SDUser"
 *                      EmpID:
 *                        example: "M8412"
 *                      OrgID:
 *                        example: "523843837"
 *                      ISMfa:
 *                        exmaple: null
 *                      MFAStatus:
 *                        example: true
 *       404:
 *        description: User does not exist
 *        content:
 *          application/json:
 *            schema:
 *              type: object
 *              properties:
 *                status: 
 *                  example: 404
 *                response:
 *                  example: "User Not Found!!"
 *       400:
 *        description: Invalid Input
 *        content: 
 *          application/json:
 *            schema:
 *              type: object
 *              properties:
 *                status:
 *                  example: 400
 *                response:
 *                  example: Invalid Input!!
 *     
 */
