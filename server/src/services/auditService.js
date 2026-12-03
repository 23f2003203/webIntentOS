const AuditLog = require('../models/AuditLog');

async function recordAudit({
  userId,
  workflowId = null,
  agent = 'System',
  action,
  status = 'INFO',
  description,
  metadata = {},
  ipAddress = '',
}) {
  return AuditLog.create({
    userId,
    workflowId,
    agent,
    action,
    status,
    description,
    metadata,
    ipAddress,
  });
}

module.exports = { recordAudit };
