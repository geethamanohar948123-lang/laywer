const Case = require('../models/Case');
const { appendAuditEvent } = require('./auditService');

let timer = null;

async function checkSlaBreaches() {
  try {
    const now = new Date();
    const overdueCases = await Case.find({
      status: 'PENDING_LAWYER_ACCEPTANCE',
      slaBreached: false,
      slaDeadline: { $ne: null, $lt: now },
    });

    for (const c of overdueCases) {
      c.slaBreached = true;
      await c.save();
      await appendAuditEvent({
        caseId: c._id,
        actorRole: 'System_SLA_Scheduler',
        action: 'SLA_48H_BREACH_FLAGGED',
        resourceType: 'Case',
        resourceId: c.systemCaseId,
        details: { slaDeadline: c.slaDeadline },
      });
    }
  } catch (err) {
    console.error('[SLA Scheduler] Error:', err.message);
  }
}

function startSlaScheduler() {
  if (timer) return;
  timer = setInterval(checkSlaBreaches, 60 * 1000);
}

function stopSlaScheduler() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

module.exports = { startSlaScheduler, stopSlaScheduler, checkSlaBreaches };
