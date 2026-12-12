import 'dotenv/config';
import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import { ObjectId } from 'mongodb';
import { COLLECTIONS } from './config/collections.js';
import { closeDatabase, connectToDatabase, getCollection } from './config/database.js';

const app = express();
const port = Number(process.env.PORT || 5000);
const frontendOrigin = process.env.FRONTEND_ORIGIN?.trim() || 'http://localhost:3000';
const allowedOrigins = [
  frontendOrigin,
  /^http:\/\/localhost:\d+$/,
  /^http:\/\/127\.0\.0\.1:\d+$/,
];

app.disable('x-powered-by');
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

const isValidPrn = (prn) => /^\d{12}$/.test(String(prn).trim());

const hashPassword = (plainPassword) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
};

const verifyPassword = (plainPassword, storedHash) => {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, key] = storedHash.split(':');
  const derivedKey = crypto.scryptSync(String(plainPassword), salt, 64);
  const keyBuffer = Buffer.from(key, 'hex');
  return keyBuffer.length === derivedKey.length && crypto.timingSafeEqual(keyBuffer, derivedKey);
};

const sanitizeStudent = (student) => {
  if (!student) return null;
  const { passwordHash, ...safeStudent } = student;
  return safeStudent;
};

// 1. Health check endpoint
app.get('/api/health', async (_request, response) => {
  try {
    const database = await connectToDatabase();
    await database.command({ ping: 1 });
    response.json({ status: 'ok', database: database.databaseName });
  } catch (error) {
    console.error('MongoDB health check failed:', error.message);
    response.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

// 2. Get existing student profile by PRN (from Student -> student_info)
app.get('/api/students/:prn', async (request, response) => {
  try {
    const normalizedPrn = request.params.prn.trim().toUpperCase();
    if (!isValidPrn(normalizedPrn)) {
      return response.status(400).json({ error: 'PRN must contain exactly 12 digits' });
    }
    const students = await getCollection(COLLECTIONS.STUDENTS);
    const student = await students.findOne({ prn: normalizedPrn });
    if (!student) {
      return response.status(404).json({ error: 'Student profile not found' });
    }
    response.json(sanitizeStudent(student));
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
});

// 3. Verify student PRN and password on login
app.post('/api/students/login', async (request, response) => {
  try {
    const { prn, password } = request.body;
    const normalizedPrn = String(prn || '').trim().toUpperCase();

    if (!isValidPrn(normalizedPrn)) {
      return response.status(400).json({ error: 'PRN must contain exactly 12 digits' });
    }
    if (!password) {
      return response.status(400).json({ error: 'Password is required' });
    }

    const students = await getCollection(COLLECTIONS.STUDENTS);
    const student = await students.findOne({ prn: normalizedPrn });

    if (!student) {
      return response.status(404).json({ error: 'No student account found for this PRN. Please register first.' });
    }
    if (!verifyPassword(password, student.passwordHash)) {
      return response.status(401).json({ error: 'Invalid password. Please try again.' });
    }

    response.json(sanitizeStudent(student));
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
});

// 4. Create or update complete student profile, password hash & resume metadata
app.post('/api/students/profile', async (request, response) => {
  try {
    const {
      prn,
      password,
      fullName,
      email,
      phone,
      faculty,
      department,
      course,
      academicYear,
      cgpa,
      skills,
      resume,
      resumeName,
      resumeUpdatedAt,
      verified,
      verificationNote,
    } = request.body;

    if (!prn || !String(prn).trim()) {
      return response.status(400).json({ error: 'PRN is required' });
    }

    const normalizedPrn = String(prn).trim().toUpperCase();
    if (!isValidPrn(normalizedPrn)) {
      return response.status(400).json({ error: 'PRN must contain exactly 12 digits' });
    }
    const students = await getCollection(COLLECTIONS.STUDENTS);

    const fieldsToSet = {
      prn: normalizedPrn,
      updatedAt: new Date(),
    };

    if (password && String(password).trim()) {
      fieldsToSet.passwordHash = hashPassword(String(password).trim());
    }
    if (fullName !== undefined) fieldsToSet.fullName = fullName;
    if (email !== undefined) fieldsToSet.email = email ? email.toLowerCase().trim() : '';
    if (phone !== undefined) fieldsToSet.phone = phone;
    if (faculty !== undefined) fieldsToSet.faculty = faculty;
    if (department !== undefined) fieldsToSet.department = department;
    if (course !== undefined) fieldsToSet.course = course;
    if (academicYear !== undefined) fieldsToSet.academicYear = academicYear;
    if (cgpa !== undefined) fieldsToSet.cgpa = String(cgpa);
    if (skills !== undefined) fieldsToSet.skills = skills;
    if (resume !== undefined) fieldsToSet.resume = resume;
    else if (resumeName !== undefined) fieldsToSet.resume = resumeName;
    if (resumeUpdatedAt !== undefined) fieldsToSet.resumeUpdatedAt = resumeUpdatedAt;
    if (verified !== undefined) fieldsToSet.verified = Boolean(verified);
    if (verificationNote !== undefined) fieldsToSet.verificationNote = verificationNote;

    await students.updateOne(
      { prn: normalizedPrn },
      {
        $set: fieldsToSet,
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );

    const savedStudent = await students.findOne({ prn: normalizedPrn });
    response.json(sanitizeStudent(savedStudent));
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
});

// 5. Get all applications submitted by a specific PRN
app.get('/api/applications/student/:prn', async (request, response) => {
  try {
    const normalizedPrn = request.params.prn.trim().toUpperCase();
    const applications = await getCollection(COLLECTIONS.APPLICATIONS);
    const items = await applications
      .find({ studentPrn: normalizedPrn })
      .sort({ createdAt: -1 })
      .toArray();
    response.json(items);
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
});

// 6. Submit a new student application using PRN
app.post('/api/applications', async (request, response) => {
  try {
    const {
      id,
      studentId,
      studentPrn,
      studentName,
      studentEmail,
      opportunityId,
      title,
      organization,
      type,
      appliedOn,
      coverNote,
      status,
      ojtTargetHours,
    } = request.body;

    if (!studentPrn || !opportunityId) {
      return response.status(400).json({ error: 'studentPrn and opportunityId are required' });
    }

    const normalizedPrn = String(studentPrn).trim().toUpperCase();
    if (!isValidPrn(normalizedPrn)) {
      return response.status(400).json({ error: 'PRN must contain exactly 12 digits' });
    }
    const applications = await getCollection(COLLECTIONS.APPLICATIONS);

    const existing = await applications.findOne({
      studentPrn: normalizedPrn,
      opportunityId,
    });
    if (existing) {
      return response.status(409).json({ error: 'You have already applied for this opportunity.' });
    }

    const record = {
      id: id || `APP-${Date.now().toString().slice(-4)}`,
      studentId: studentId || '',
      studentPrn: normalizedPrn,
      studentName: studentName || '',
      studentEmail: studentEmail ? studentEmail.toLowerCase().trim() : '',
      opportunityId,
      title: title || '',
      organization: organization || '',
      type: type || 'internship',
      appliedOn: appliedOn || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      coverNote: coverNote || '',
      status: status || 'Applied',
      interviewAt: '',
      interviewMode: '',
      interviewDetails: '',
      interviewNotes: '',
      offerDetails: '',
      offerFile: '',
      joiningDate: '',
      offerAccepted: false,
      ojtStartDate: '',
      ojtEndDate: '',
      ojtTargetHours: ojtTargetHours || (type === 'internship' ? 240 : 0),
      ojtCompletedHours: 0,
      attendancePercent: 0,
      attendanceFile: '',
      certificateFile: '',
      evaluationRemark: '',
      facultyVerifiedCompletion: false,
      createdAt: new Date(),
    };

    const result = await applications.insertOne(record);
    response.status(201).json({ _id: result.insertedId, ...record });
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
});

// 7. Update an application (e.g., accepting an offer)
app.patch('/api/applications/:id', async (request, response) => {
  try {
    const applications = await getCollection(COLLECTIONS.APPLICATIONS);
    const filter = ObjectId.isValid(request.params.id)
      ? { _id: new ObjectId(request.params.id) }
      : { id: request.params.id };

    const result = await applications.findOneAndUpdate(
      filter,
      { $set: { ...request.body, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    if (!result) {
      return response.status(404).json({ error: 'Application not found' });
    }
    response.json(result);
  } catch (error) {
    response.status(400).json({ error: error.message });
  }
});

// --- COMPANY ROUTES (Companies -> company_info) ---

// Get all companies


// Create or update company profile in Companies -> company_info without duplicates
app.post('/api/companies/profile', async (request, response) => {
  try {
    const {
      id,
      name,
      email,
      contactPerson,
      phone,
      website,
      industry,
      description,
      status,
    } = request.body;

    if (!name || !email) {
      return response.status(400).json({ error: 'Company name and email are required' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedId = id ? String(id).trim() : '';
    const companies = await getCollection(COLLECTIONS.COMPANIES);

    const filter = normalizedId
      ? { $or: [{ id: normalizedId }, { email: normalizedEmail }] }
      : { email: normalizedEmail };

    const existingCompany = await companies.findOne(filter);
    const resolvedId = existingCompany?.id || normalizedId || `CMP-${Date.now().toString().slice(-4)}`;

    const fieldsToSet = {
      id: resolvedId,
      name: name.trim(),
      email: normalizedEmail,
      contactPerson: contactPerson ?? existingCompany?.contactPerson ?? '',
      phone: phone ?? existingCompany?.phone ?? '',
      website: website ?? existingCompany?.website ?? '',
      industry: industry ?? existingCompany?.industry ?? '',
      description: description ?? existingCompany?.description ?? '',
      updatedAt: new Date(),
    };

    const setOnInsertFields = {
      createdAt: new Date(),
    };

    if (status !== undefined) {
      fieldsToSet.status = status;
    } else {
      setOnInsertFields.status = 'Pending review';
    }

    await companies.updateOne(
      existingCompany ? { _id: existingCompany._id } : filter,
      {
        $set: fieldsToSet,
        $setOnInsert: setOnInsertFields,
      },
      { upsert: true }
    );

    const savedCompany = await companies.findOne({ email: normalizedEmail });
    response.json(savedCompany);
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
});

// --- INTERNSHIP & JOB ROUTES (Internships -> internship_info, Jobs -> job_info) ---

// Get all companies
app.get('/api/companies', async (_request, response) => {
  try {
    const companies = await getCollection(COLLECTIONS.COMPANIES);
    const items = await companies.find({}).sort({ createdAt: -1 }).toArray();
    const normalized = items.map((c) => ({
      ...c,
      id: c.id || String(c._id),
      status: c.status || 'Pending review',
    }));
    response.json(normalized);
  } catch (error) {
    console.error('GET /api/companies error:', error);
    response.status(500).json({ error: error.message });
  }
});

// Get all opportunities from both internship_info and job_info
app.get('/api/opportunities', async (_request, response) => {
  try {
    const internshipsCol = await getCollection(COLLECTIONS.INTERNSHIPS);
    const jobsCol = await getCollection(COLLECTIONS.JOBS);

    const [internships, jobs] = await Promise.all([
      internshipsCol.find({}).sort({ createdAt: -1 }).toArray(),
      jobsCol.find({}).sort({ createdAt: -1 }).toArray(),
    ]);

    const normalizedInternships = internships.map((item) => ({
      ...item,
      id: item.id || String(item._id),
      type: 'internship',
      approvalStatus: item.approvalStatus || 'Pending review',
    }));

    const normalizedJobs = jobs.map((item) => ({
      ...item,
      id: item.id || String(item._id),
      type: 'job',
      approvalStatus: item.approvalStatus || 'Pending review',
    }));

    response.json([...normalizedInternships, ...normalizedJobs]);
  } catch (error) {
    console.error('GET /api/opportunities error:', error);
    response.status(500).json({ error: error.message });
  }
});

// Store internship (Internships -> internship_info) OR job (Jobs -> job_info)
app.post('/api/opportunities', async (request, response) => {
  try {
    const vacancy = request.body;
    const isJob = String(vacancy.type || '').toLowerCase() === 'job';
    const targetCollection = isJob ? COLLECTIONS.JOBS : COLLECTIONS.INTERNSHIPS;

    const collection = await getCollection(targetCollection);
    const record = {
      ...vacancy,
      id: vacancy.id || `${isJob ? 'JOB' : 'INT'}-${Date.now().toString().slice(-4)}`,
      type: isJob ? 'job' : 'internship',
      approvalStatus: vacancy.approvalStatus || 'Pending review',
      createdAt: new Date(),
    };

    const result = await collection.insertOne(record);
    response.status(201).json({ _id: result.insertedId, ...record });
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
});

// Update vacancy status or fields in internship_info or job_info
app.patch('/api/opportunities/:id', async (request, response) => {
  try {
    const { id } = request.params;
    const updates = { ...request.body, updatedAt: new Date() };
    delete updates._id;

    const filter = ObjectId.isValid(id)
      ? { $or: [{ id }, { _id: new ObjectId(id) }] }
      : { id };

    const internshipsCol = await getCollection(COLLECTIONS.INTERNSHIPS);
    const jobsCol = await getCollection(COLLECTIONS.JOBS);

    let updated = await internshipsCol.findOneAndUpdate(
      filter,
      { $set: updates },
      { returnDocument: 'after' }
    );

    if (!updated) {
      updated = await jobsCol.findOneAndUpdate(
        filter,
        { $set: updates },
        { returnDocument: 'after' }
      );
    }

    if (!updated) {
      return response.status(404).json({ error: 'Opportunity not found' });
    }
    response.json(updated);
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
});

// 8. Generic GET all documents from any allowed collection (MUST stay below specific routes)
app.get('/api/:collection', async (request, response) => {
  try {
    const collection = await getCollection(request.params.collection);
    const items = await collection.find({}).toArray();
    response.json(items);
  } catch (error) {
    const status = error.message.startsWith('Unknown OJT collection') ? 400 : 500;
    response.status(status).json({ error: error.message });
  }
});

// 9. Generic POST insert into any allowed collection (MUST stay below specific routes)
app.post('/api/:collection', async (request, response) => {
  try {
    const collection = await getCollection(request.params.collection);
    const payload = { ...request.body, createdAt: new Date() };
    const result = await collection.insertOne(payload);
    response.status(201).json({ insertedId: result.insertedId, ...payload });
  } catch (error) {
    const status = error.message.startsWith('Unknown OJT collection') ? 400 : 500;
    response.status(status).json({ error: error.message });
  }
});

// 10. Generic DELETE a document by MongoDB _id
app.delete('/api/:collection/:id', async (request, response) => {
  try {
    const collection = await getCollection(request.params.collection);
    const result = await collection.deleteOne({ _id: new ObjectId(request.params.id) });
    if (result.deletedCount === 0) {
      return response.status(404).json({ error: 'Record not found' });
    }
    response.json({ deleted: true });
  } catch (error) {
    response.status(400).json({ error: error.message });
  }
});

async function startServer() {
  let server;

  try {
    const database = await connectToDatabase();
    await database.command({ ping: 1 });

    server = app.listen(port, () => {
      console.log(`OJT backend listening on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Could not start the OJT backend:', error.message);
    try {
      await closeDatabase();
    } catch (closeError) {
      console.error('Could not close the MongoDB client:', closeError.name);
    }
    process.exitCode = 1;
    return;
  }

  const shutdown = () => {
    server.close(async (serverError) => {
      if (serverError) {
        console.error('Could not close the HTTP server:', serverError.name);
        process.exitCode = 1;
      }

      try {
        await closeDatabase();
      } catch (error) {
        console.error('Could not close the MongoDB client:', error.name);
        process.exitCode = 1;
      }
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

await startServer();