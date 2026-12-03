const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const approvalController = require('../controllers/approvalController');

const router = express.Router();
router.use(authMiddleware);

router.get('/', approvalController.listApprovals);
router.get('/pending', approvalController.getPendingApprovals);
router.get('/:id', approvalController.getApprovalById);
router.post('/:id/approve', approvalController.approveAction);
router.post('/:id/reject', approvalController.rejectAction);
router.post('/:id/modify', approvalController.modifyApproval);

module.exports = router;
