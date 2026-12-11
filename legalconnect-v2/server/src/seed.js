const bcrypt = require('bcryptjs');
const User = require('./models/User');
const LawyerProfile = require('./models/LawyerProfile');
const Case = require('./models/Case');
const CaseAssignment = require('./models/CaseAssignment');
const PoliceRecord = require('./models/PoliceRecord');
const CourtReport = require('./models/CourtReport');
const LawyerNote = require('./models/LawyerNote');
const { saveEncryptedObject } = require('./config/storage');
const { sha256Buffer } = require('./services/hashService');
const { appendAuditEvent } = require('./services/auditService');

async function seedDatabase() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return { seeded: false, message: 'Database already contains data' };
  }

  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  const [client, lawyerA, lawyerB, lawyerC, policeIo] = await User.create([
    {
      name: 'Aarav Sharma (Client)',
      email: 'client@legalconnect.in',
      passwordHash,
      role: 'Client',
      phone: '+91-98450-11223',
      city: 'Bengaluru',
      preferredLanguage: 'en',
    },
    {
      name: 'Adv. Meera Deshmukh',
      email: 'advocate.a@legalconnect.in',
      passwordHash,
      role: 'Lawyer',
      phone: '+91-98451-33445',
      city: 'Bengaluru',
      preferredLanguage: 'kn',
    },
    {
      name: 'Adv. Rohan Kulkarni',
      email: 'advocate.b@legalconnect.in',
      passwordHash,
      role: 'Lawyer',
      phone: '+91-98452-55667',
      city: 'Bengaluru',
      preferredLanguage: 'hi',
    },
    {
      name: 'Adv. Kavitha Nair',
      email: 'advocate.c@legalconnect.in',
      passwordHash,
      role: 'Lawyer',
      phone: '+91-98453-77889',
      city: 'Mysuru',
      preferredLanguage: 'kn',
    },
    {
      name: 'Inspector Rajesh Gowda (IO)',
      email: 'io.police@legalconnect.in',
      passwordHash,
      role: 'Police_IO',
      city: 'Bengaluru',
      stationName: 'Koramangala Cyber Crime PS',
      badgeNumber: 'KAR-BLR-4419',
    },
  ]);

  await LawyerProfile.create([
    {
      userId: lawyerA._id,
      barEnrolmentNumber: 'KAR/1428/2014',
      barEnrolmentYear: 2014,
      stateBarCouncil: 'Karnataka State Bar Council',
      practiceCategories: ['Cyber Crime', 'Criminal Defense', 'Economic Offences'],
      city: 'Bengaluru',
      courtsPracticing: ['High Court of Karnataka', 'City Civil & Sessions Court, Bengaluru'],
      languages: ['English', 'Kannada', 'Hindi'],
      availabilityStatus: 'AVAILABLE',
    },
    {
      userId: lawyerB._id,
      barEnrolmentNumber: 'KAR/2891/2018',
      barEnrolmentYear: 2018,
      stateBarCouncil: 'Karnataka State Bar Council',
      practiceCategories: ['Criminal Defense', 'Bail & Anticipatory Bail', 'Matrimonial & Family'],
      city: 'Bengaluru',
      courtsPracticing: ['City Civil & Sessions Court, Bengaluru', 'Magistrate Courts'],
      languages: ['English', 'Hindi'],
      availabilityStatus: 'AVAILABLE',
    },
    {
      userId: lawyerC._id,
      barEnrolmentNumber: 'KAR/0942/2011',
      barEnrolmentYear: 2011,
      stateBarCouncil: 'Karnataka State Bar Council',
      practiceCategories: ['Property & Civil', 'Criminal Defense', 'Consumer'],
      city: 'Mysuru',
      courtsPracticing: ['District & Sessions Court, Mysuru'],
      languages: ['English', 'Kannada'],
      availabilityStatus: 'LIMITED',
    },
  ]);

  // Case 1: Post-July 1, 2024 (BNS / BNSS / BSA + IT Act)
  const case1 = await Case.create({
    systemCaseId: 'LC-2025-88A1F2',
    title: 'UPI Phishing & Identity Impersonation Fraud',
    category: 'Cyber Crime',
    city: 'Bengaluru',
    clientId: client._id,
    activeLawyerId: lawyerA._id,
    assignedIoId: policeIo._id,
    firNumber: 'FIR/0142/2025',
    cnrNumber: 'KABR01-004821-2025',
    policeStation: 'Koramangala Cyber Crime PS',
    incidentDate: new Date('2025-02-14'),
    applicableRegime: 'NEW_CRIMINAL_LAWS_2023',
    rawNarrative:
      'On 14 February 2025, an unknown caller impersonating my bank manager deceived me into sharing a screen-mirroring OTP, resulting in unauthorized UPI transfers of Rs. 2,40,000. When I confronted the number, they threatened to leak my Aadhaar details online.',
    rawNarrativeLanguage: 'en',
    structuredFacts: {
      summary: 'Unauthorized UPI transfer of Rs. 2,40,000 via bank impersonation and OTP deception, followed by intimidation.',
      timeline: [
        '2025-02-14: Impersonation call received claiming KYC suspension.',
        '2025-02-14: Rs. 2,40,000 debited across 4 UPI transactions.',
        '2025-02-15: Threatening messages received on WhatsApp.',
      ],
      partiesInvolved: ['Aarav Sharma (Informant)', 'Unknown Caller / Impersonator'],
      keyLocations: ['Bengaluru (Koramangala)'],
      confirmedByClient: true,
      confirmedAt: new Date('2025-02-16'),
    },
    status: 'ACTIVE',
    nextHearingDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
  });

  await CaseAssignment.create({
    caseId: case1._id,
    lawyerId: lawyerA._id,
    assignedByClientId: client._id,
    status: 'ACCEPTED',
    conflictCheckConfirmed: true,
    nocCleared: true,
    acceptedAt: new Date('2025-02-16'),
  });

  // Sample encrypted FIR document
  const firContent = Buffer.from(
    'FIRST INFORMATION REPORT (FIR/0142/2025)\nStation: Koramangala Cyber Crime PS\nInformant: Aarav Sharma\nIncident Date: 2025-02-14\nOffence: Online cheating by impersonation and unauthorized UPI transfer of INR 2,40,000.\n',
    'utf8'
  );
  const firHash = sha256Buffer(firContent);
  const firKey = saveEncryptedObject('SEED_FIR_0142_2025.txt', firContent);

  await PoliceRecord.create({
    caseId: case1._id,
    uploadedByUserId: policeIo._id,
    uploadedByRole: 'Police_IO',
    recordType: 'FIR',
    title: 'Certified FIR Copy (FIR/0142/2025)',
    recordSource: 'IO_VERIFIED',
    disclosureClass: 'CLIENT_AND_LAWYER',
    version: 1,
    originalFilename: 'FIR_0142_2025.txt',
    mimeType: 'text/plain',
    fileSize: firContent.length,
    storageKey: firKey,
    sha256Hash: firHash,
    ocrText: firContent.toString('utf8'),
    ocrVerified: true,
    firNumber: 'FIR/0142/2025',
  });

  const forensicContent = Buffer.from(
    'CYBER FORENSIC CDR & IP TRACE (LAWYER ONLY REDACTED)\nIP Trace: 103.xx.xx.14\nBank Mule Account Frozen under BNSS.\n',
    'utf8'
  );
  const forensicHash = sha256Buffer(forensicContent);
  const forensicKey = saveEncryptedObject('SEED_FORENSIC_0142_2025.txt', forensicContent);

  await PoliceRecord.create({
    caseId: case1._id,
    uploadedByUserId: policeIo._id,
    uploadedByRole: 'Police_IO',
    recordType: 'FORENSIC_REPORT',
    title: 'Preliminary Cyber Forensic IP & CDR Trace',
    recordSource: 'IO_VERIFIED',
    disclosureClass: 'LAWYER_ONLY_REDACTED',
    version: 1,
    originalFilename: 'Forensic_Trace_0142.txt',
    mimeType: 'text/plain',
    fileSize: forensicContent.length,
    storageKey: forensicKey,
    sha256Hash: forensicHash,
    ocrText: forensicContent.toString('utf8'),
    ocrVerified: true,
    firNumber: 'FIR/0142/2025',
  });

  await CourtReport.create({
    caseId: case1._id,
    lawyerId: lawyerA._id,
    courtName: 'ACMM Cyber Crime Special Court, Bengaluru',
    hearingDate: new Date(Date.now() - 5 * 24 * 3600 * 1000),
    nextHearingDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    orderSummary: 'Notice issued to bank nodal officer for preservation of CCTV & KYC logs under BSA Section 63.',
    stage: 'Notice & Preservation',
    visibleToClient: true,
  });

  await LawyerNote.create({
    caseId: case1._id,
    ownerLawyerId: lawyerA._id,
    title: 'Private Strategy — Sec 63 BSA Certificate',
    content: 'Ensure client preserves original handset and bank SMS logs before next hearing.',
    tags: ['strategy', 'bsa-63'],
  });

  // Case 2: Pre-July 1, 2024 (Legacy IPC / CrPC / IEA) - Standalone without IO
  const case2 = await Case.create({
    systemCaseId: 'LC-2024-31C9B4',
    title: 'Commercial Advance Cheating & Breach of Trust (2023 Incident)',
    category: 'Economic Offences',
    city: 'Bengaluru',
    clientId: client._id,
    activeLawyerId: lawyerA._id,
    incidentDate: new Date('2023-11-10'),
    applicableRegime: 'LEGACY_IPC_CRPC_IEA',
    rawNarrative:
      'In November 2023, a vendor entrusted with Rs. 8,50,000 advance for machinery supply misappropriated the funds and issued forged delivery challans.',
    rawNarrativeLanguage: 'en',
    structuredFacts: {
      summary: 'Misappropriation of Rs. 8,50,000 advance entrusted for machinery in Nov 2023.',
      timeline: ['2023-11-10: Advance payment transferred via RTGS.', '2023-12-05: Vendor absconded.'],
      partiesInvolved: ['Aarav Sharma (Client)', 'M/s Apex Industrial Suppliers'],
      keyLocations: ['Bengaluru'],
      confirmedByClient: true,
      confirmedAt: new Date('2024-01-12'),
    },
    status: 'PENDING_LAWYER_ACCEPTANCE',
    slaDeadline: new Date(Date.now() + 36 * 3600 * 1000),
  });

  await CaseAssignment.create({
    caseId: case2._id,
    lawyerId: lawyerA._id,
    assignedByClientId: client._id,
    status: 'PENDING',
  });

  await appendAuditEvent({
    caseId: case1._id,
    actorUserId: client._id,
    actorRole: 'Client',
    action: 'CASE_SEEDED',
    resourceType: 'Case',
    resourceId: case1.systemCaseId,
  });

  return { seeded: true, message: 'Demo personas and sample cases seeded successfully' };
}

if (require.main === module) {
  require('dotenv').config();
  const { connectDB, disconnectDB } = require('./config/db');
  connectDB()
    .then(() => seedDatabase())
    .then((res) => {
      console.log('[Seed]', res.message);
      return disconnectDB();
    })
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
