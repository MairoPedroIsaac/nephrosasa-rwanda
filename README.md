# NephroSasa Rwanda

**Kidney health record and doctor sharing platform for Rwanda**

> *"Monitor Your Kidneys. Before It's Too Late."*

NephroSasa Rwanda is for Rwandan adults with hypertension or Type 2 diabetes. Patients log blood pressure, blood sugar and lab results over time, share them with a verified nephrologist through a QR code, and book consultations.

The project also contains a Random Forest model that estimates kidney risk. **Its score is calculated and stored, but it is not shown to patients or doctors**, because it has not been clinically validated. NephroSasa Rwanda does not give a medical diagnosis.

---

## Core Features

**Patient**
- Registration with email confirmation, login, password reset, and a request to delete the account
- Readings in Home mode (3 fields) or Clinic mode (10 fields), all self-reported
- Emails through SendGrid on registration and after each saved reading
- Health history with mode indicators, expandable clinic lab details, and CSV export
- A QR code or link that only verified doctors can use, and that expires after 24 hours
- A list of doctors with access, a button to remove them, and a history of who opened the record
- English, French and Kinyarwanda
- Consultation booking with verified nephrologists (Virtual or In-Person)

**Doctor**
- Registration with RMDC medical licence number, verified manually via Django admin
- No patient data or bookings until the account is verified
- Doctor dashboard with patient count and today's consultations
- QR code scanning to get access to a patient's readings, until the patient removes it
- My Patients list
- Schedule management: confirm or cancel consultation requests, add session links for virtual consultations
- Profile editing (name, phone, photo, password)

---

## Deployed Version

* **Live Frontend (Vercel):** https://nephrosasa-rwanda.vercel.app
* **Live Backend (Render):** https://nephrosasa-rwanda.onrender.com

> The backend runs on Render's free plan. The first request after a quiet period can take about a minute.

---

## Screenshots

The current design, captured from a local run with demo data. Every image is in [`docs/screenshots/`](docs/screenshots/), numbered in the order below.

### Patient portal

<p align="center"><img src="docs/screenshots/04-patient-dashboard-light.png" alt="Patient dashboard" width="860"><br><sub>Dashboard</sub></p>

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/06-patient-log-vitals.png" alt="Log vitals" width="420"><br><sub>Log vitals</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/07-patient-health-history.png" alt="Health history" width="420"><br><sub>Health history</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/08-patient-consultations.png" alt="Consultations" width="420"><br><sub>Consultations</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/09-patient-share-record.png" alt="Share record by QR" width="420"><br><sub>Share record by QR</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/05-patient-dashboard-dark.png" alt="Patient dashboard in dark mode" width="560"><br><sub>Dark mode</sub></td>
    <td align="center"><img src="docs/screenshots/10-patient-dashboard-phone.png" alt="Patient dashboard on a phone" width="205"><br><sub>On a phone</sub></td>
  </tr>
</table>

### Doctor portal

<p align="center"><img src="docs/screenshots/11-doctor-dashboard.png" alt="Doctor dashboard" width="860"><br><sub>Dashboard</sub></p>

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/12-doctor-patients.png" alt="My patients" width="420"><br><sub>My patients</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/13-doctor-schedule.png" alt="Schedule" width="420"><br><sub>Schedule</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/14-doctor-prescriptions.png" alt="Prescriptions" width="420"><br><sub>Prescriptions</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/15-doctor-scan-qr.png" alt="Scan patient QR" width="420"><br><sub>Scan patient QR</sub></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="docs/screenshots/16-doctor-patient-record.png" alt="A patient record opened by a doctor" width="420"><br><sub>A patient's readings</sub></td>
  </tr>
</table>

### Public pages and sign in

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/01-home.png" alt="Home page" width="280"><br><sub>Home</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/02-login.png" alt="Sign in" width="280"><br><sub>Sign in</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/03-forgot-password.png" alt="Forgot password" width="280"><br><sub>Forgot password</sub></td>
  </tr>
</table>

---

## Demo Video

[Click here to watch the 5-minute core functionality demo](https://youtu.be/wWy2c76qtjU)

> The video shows the capstone version. Since then, the risk score has been hidden and record sharing has changed.
>
> Video covers: patient registration, vitals logging (Home and Clinic modes), AI risk scoring (LOW/MEDIUM/HIGH), email alerts, health history, and multi-device responsiveness. Sign-up and sign-in flows are not the focus.

---

## Testing Evidence (Capstone)

These are the original capstone test screenshots, kept as submitted. They show the risk score, which the current version hides. All testing screenshots are located in the `testing/screenshots/` folder.

| #  | File                                      | Description                             |
| -- | ----------------------------------------- | --------------------------------------- |
| 01 | `01_laptop_low_home_vitals_form.png`      | Home mode vitals form — LOW risk values |
| 02 | `02_laptop_low_dashboard_risk.png`        | Dashboard showing LOW RISK score        |
| 03 | `03_laptop_low_health_history.png`        | Health history entry — LOW              |
| 04 | `04_laptop_low_email.png`                 | Email alert — LOW RISK                  |
| 05 | `05_laptop_low_dashboard_overview.png`    | Full dashboard overview                 |
| 06 | `06_laptop_medium_clinic_vitals_form.png` | Clinic mode — MEDIUM risk values        |
| 07 | `07_laptop_medium_dashboard_risk.png`     | Dashboard showing MEDIUM RISK score     |
| 08 | `08_laptop_medium_health_history.png`     | Health history entry — MEDIUM           |
| 09 | `09_laptop_medium_email.png`              | Email alert — MEDIUM RISK               |
| 10 | `10_laptop_medium_dashboard_overview.png` | Full dashboard overview                 |
| 11 | `11_laptop_high_clinic_vitals_form.png`   | Clinic mode — HIGH risk values          |
| 12 | `12_laptop_high_dashboard_risk.png`       | Dashboard showing HIGH RISK score       |
| 13 | `13_laptop_high_health_history.png`       | Health history entry — HIGH             |
| 14 | `14_laptop_high_email.png`                | Email alert — HIGH RISK                 |
| 15 | `15_laptop_high_dashboard_overview.png`   | Full dashboard overview                 |
| 16 | `16_iphone_low_dashboard.png`             | iPhone simulation (DevTools) — LOW RISK dashboard    |
| 17 | `17_iphone_low_history.png`               | iPhone simulation (DevTools) — health history        |
| 18 | `18_iphone_medium_dashboard.png`          | iPhone simulation (DevTools) — MEDIUM RISK dashboard |
| 19 | `19_iphone_medium_history.png`            | iPhone simulation (DevTools) — health history        |               |
| 20 | `20_samsung_medium_dashboard.png`         | Samsung simulation (DevTools) — MEDIUM RISK dashboard |
| 21 | `21_samsung_medium_history.png`           | Samsung simulation (DevTools) — health history        |
| 22 | `22_samsung_high_dashboard.png`           | Samsung simulation (DevTools) — HIGH RISK dashboard   |
| 23 | `23_samsung_high_history.png`             | Samsung simulation (DevTools) — health history
| 24 | `24_doctor_dashboard_overview.png`  | Doctor dashboard — overview                                   |
| 25 | `25_doctor_dashboard_verified.png`  | Doctor dashboard — verified badge, Practice Overview stats    |
| 26 | `26_doctor_my_patients.png`         | My Patients list                                               |
| 27 | `27_doctor_scan_qr.png`             | QR code scanner for patient health records                    |
| 28 | `28_doctor_schedule_confirmed.png`  | Schedule — confirmed consultation                              |
| 29 | `29_doctor_profile.png`             | Doctor profile page                                            |


> Note: Screenshots 01-23 document the core vitals logging, AI risk scoring, and multi-device testing described in the original capstone proposal. Screenshots 24-29 document doctor-side features (dashboard, My Patients, QR scanning, consultation scheduling, profile) built afterward as an expanded scope. All features are also demonstrated live in the demo video.

---

## Technology Stack

| Layer      | Technology                          | Purpose                     |
| ---------- | ----------------------------------- | --------------------------- |
| Frontend   | Next.js 16, TypeScript, TailwindCSS | Web application             |
| Backend    | Django 5.2, Django REST Framework   | API server                  |
| Database   | PostgreSQL via Supabase             | Longitudinal health records |
| AI Model   | scikit-learn Random Forest          | Research risk score, hidden |
| Email      | SendGrid (HTTP API)                 | Account and reading emails  |
| Deployment | Vercel (frontend), Render (backend) | Cloud hosting               |
| Auth       | JWT in HttpOnly cookies             | Login, cancelled on logout  |

---

## Installation and Setup (Step by Step)

### Prerequisites

* Python 3.11 or 3.12
* Node.js 20.9+
* Git

---

### 1. Clone the Repository

```bash
git clone https://github.com/MairoPedroIsaac/nephrosasa-rwanda.git
cd nephrosasa-rwanda
```

---

### 2. Backend Setup (Django)

```bash
cd backend

python -m venv venv312

# Windows
source venv312/Scripts/activate

# Mac/Linux
# source venv312/bin/activate

pip install -r requirements.txt
```

```bash
cp .env.example .env
```

This uses a separate SQLite database on your computer. The backend refuses to start locally with a remote `DATABASE_URL`, so local work can never touch patient data. Production settings belong only in Render.

Run migrations and start the server:

```bash
python manage.py migrate
python manage.py runserver
```

---

### 3. Frontend Setup (Next.js)

```bash
cd frontend
npm install
```

Create a `.env.local` file inside the `frontend/` folder:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

The website passes every `/api` request on to this address, so the browser only ever talks to the website.

Start the frontend:

```bash
npm run dev
```

---

### 4. Access the App

* Frontend: `http://localhost:3000`
* Backend Admin: `http://localhost:8000/admin`

### 5. Local demo data (optional)

Choose a `DEMO_PASSWORD` in `backend/.env`, then load the demo accounts into your local database:

```bash
cd backend
python manage.py migrate
python manage.py shell -c "exec(open('scripts/seed_demo.py', encoding='utf-8').read())"
python manage.py runserver
```

Demo logins (password: the `DEMO_PASSWORD` you chose):

* Patient: `patient@demo.nephrosasa.rw`
* Doctor: `doctor@demo.nephrosasa.rw`

Password reset works locally too. When no SendGrid key is set, the reset link is printed in the Django console.

---

## Automated Tests

GitHub Actions runs these on every push and pull request (`.github/workflows/tests.yml`). They use temporary databases.

```bash
# Backend, from backend/ (uses a temporary test database)
python manage.py test api -p 'tests*.py'

# Website, from frontend/
npm test
npx tsc --noEmit

# Risk model, from the main folder
pytest nephrosasa-ai/test_model.py

# Load test safety check, from load_test/
python -m unittest test_load_test
```

---

## Privacy and Security

* Only a verified doctor with the patient's permission can open a record. Each opening is logged and shown to the patient.
* Pages with an account or health information never load Google Translate. It is used only on Home, About, Contact and Privacy Policy.
* The login is kept in cookies that scripts cannot read. Eight wrong passwords lock an account for 15 minutes.
* Record sharing is off on the live server until `RECORD_SHARING_ENABLED=True` is set in Render. `False` switches off all share links and shared records at once.
* Never commit passwords or keys. Production values belong only in Render and Vercel.

---

## Related Files

| File                                                             | Description                                                |
| ---------------------------------------------------------------- | ---------------------------------------------------------- |
| `docs/Mairo_Pedro_Isaac_Capstone_Report_Submission.pdf`          | Capstone report                                            |
| `docs/TESTING_REPORT.md`                                         | Testing analysis, results, discussion, and recommendations |
| `backend/api/ml_models/nephrosasa_model.pkl`                     | Trained Random Forest model                                |
| `nephrosasa-ai/`                                                 | Model training code and dataset                            |
| `testing/screenshots/`                                           | All 29 testing screenshots                                 |                                       |

---

## Known Limitations

1. The risk model was trained on a public dataset, not on Rwandan patients, and has not been clinically validated. This is why its score is hidden. The form collects 3 fields in Home mode and 10 fields in Clinic mode. When only 3 fields are submitted, the model uses fixed values for the rest. Age, smoking and family history are always fixed values, which reduces real-world accuracy below the reported 84.94%.

2. Email delivery uses SendGrid single-sender verification without a custom domain. Emails may land in spam.

3. Africa's Talking SMS reminders (7-day and 14-day missed follow-up) and MTN Mobile Money / Airtel Money payment integration for consultations are not built yet. Prescriptions are not built yet either. Doctor RMDC verification currently requires manual approval via Django admin. A dedicated verification interface is a Phase 2 feature.

4. The free Render plan can suspend the backend when its monthly limit is reached. The free Supabase plan has no automatic backups, so take a manual backup before each migration.

5. Access rules are enforced by the backend. Row Level Security is not enabled in Supabase, so the Supabase Data API must stay switched off.

6. The Kinyarwanda and French texts still need a review by a fluent speaker, above all the medical words.

---

## AI Model Details

* **Algorithm:** Random Forest Classifier
* **Dataset:** El Kharoua Chronic Kidney Disease Dataset (1,659 records, Kaggle 2024)
* **Test Accuracy:** 84.94% on 20% of this dataset held back from training
* **Baseline (Logistic Regression):** 74.70%
* **Cross-Validation Mean:** 79.12% (5-fold, std 1.36%)
* **Class Balancing:** SMOTE oversampling applied to training split
* **Output:** LOW, MEDIUM, or HIGH kidney risk with confidence percentage
