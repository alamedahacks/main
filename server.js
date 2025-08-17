const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const PUBLIC_DIR = path.join(__dirname, 'public');
const CSV_PATH = path.join(DATA_DIR, 'registrations.csv');
const JSON_PATH = path.join(DATA_DIR, 'registrations.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(PUBLIC_DIR));

function ensureCsvHeader() {
  if (!fs.existsSync(CSV_PATH)) {
    const header = 'timestamp,fullName,email,discordUsername,registrationType,soloPreference,teamSize,teamMembers,programmingLanguages,additionalComments\n';
    fs.writeFileSync(CSV_PATH, header, 'utf8');
  }
}

function appendToCsv(rec) {
  ensureCsvHeader();
  const row = [
    new Date().toISOString(),
    rec.fullName || '',
    rec.email || '',
    rec.discordUsername || '',
    rec.registrationType || '',
    rec.soloPreference || '',
    rec.teamSize || '',
    JSON.stringify(rec.teamMembers || []),
    rec.programmingLanguages || '',
    rec.additionalComments || ''
  ].join(',') + '\n';
  fs.appendFileSync(CSV_PATH, row, 'utf8');
}

function appendToJson(rec) {
  let list = [];
  if (fs.existsSync(JSON_PATH)) {
    try { list = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8') || '[]'); } catch {}
  }
  list.push({ ...rec, timestamp: new Date().toISOString() });
  fs.writeFileSync(JSON_PATH, JSON.stringify(list, null, 2), 'utf8');
}

app.post('/api/register', (req, res) => {
  const rec = req.body || {};
  if (!rec.fullName || !rec.email || !rec.discordUsername) {
    return res.status(400).json({ ok: false, error: 'Missing required fields.' });
  }
  try {
    appendToCsv(rec);
    appendToJson(rec);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Failed to save.' });
  }
});

app.get('/api/registrations', (req, res) => {
  if (!fs.existsSync(JSON_PATH)) return res.json([]);
  try {
    const data = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8') || '[]');
    res.json(data);
  } catch (e) {
    res.status(500).json({ ok: false, error: 'Failed to read.' });
  }
});

app.get('/export.csv', (req, res) => {
  ensureCsvHeader();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="registrations.csv"');
  fs.createReadStream(CSV_PATH).pipe(res);
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
});

app.listen(PORT, () => console.log('Server running on http://localhost:' + PORT));
