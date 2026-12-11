const Case = require('../models/Case');
const CaseAssignment = require('../models/CaseAssignment');
const { appendAuditEvent } = require('./auditService');

let timer = null;

/**
 * Checks for PENDING_LAWYER_ACCEPTANCE cases past their 48-hour slaDeadline,
 * automatically expires & rejects them, clears activeLawyerId so they disappear
 * from the advocate's queue, and logs to the hash-chained AuditLog.
 */
async function checkSlaBreaches() {
  try {
    const now = new Date();
    const overdueCases = await Case.find({
      status: 'PENDING_LAWYER_ACCEPTANCE',
      slaDeadline: { $ne: null, $lt: now },
    });

    for (const c of overdueCases) {
      const timedOutLawyerId = c.activeLawyerId;
      c.status = 'EXPIRED';
      c.slaBreached = true;
      c.activeLawyerId = null;
      await c.save();

      await CaseAssignment.updateMany(
        { caseId: c._id, status: 'PENDING' },
        {
          $set: {
            status: 'EXPIRED',
            endedAt: now,
            endReason: '48-hour SLA expired — automatically rejected',
          },
        }
      );

      await appendAuditEvent({
        caseId: c._id,
        actorRole: 'System_SLA_Scheduler',
        action: 'SLA_48H_EXPIRED_AUTO_REJECTED',
        resourceType: 'Case',
        resourceId: c.systemCaseId,
        details: { slaDeadline: c.slaDeadline, timedOutLawyerId },
      });
    }
  } catch (err) {
    console.error('[SLA Scheduler] Error:', err.message);
  }
}

function startSlaScheduler() {
  if (timer) return;
  checkSlaBreaches();
  timer = setInterval(checkSlaBreaches, 60 * 1000);
}

function stopSlaScheduler() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

module.exports = { startSlaScheduler, stopSlaScheduler, checkSlaBreaches };
