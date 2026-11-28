# Hospital Clinical Information System (Group 4)

Web application for managing patients, doctors, appointments, medical records and prescriptions in a hospital.
Built with React + Redux Toolkit (frontend), Node.js + Express (backend) and MongoDB (database).

## Run with Docker

```bash
git clone https://github.com/elvisstone/hospital-clinic-information-system-group-4.git
cd hospital-clinic-information-system-group-4
docker compose up --build
```

Then open **http://localhost:3000**

The database (collections and sample data) is created automatically on first start.
To start from scratch: `docker compose down -v` and run the command again.

## Test accounts

| Role | Username | Password | Permissions |
|---|---|---|---|
| Admin | `admin` | `admin123` | Sees and manages everything: all patients, all appointments, all medical records and prescriptions, medication catalog, delete operations |
| Doctor | `doctor` | `doctor123` | Sees only patients with appointments and own appointments. Writes medical records and prescriptions for own appointments |
| Receptionist | `reception` | `reception123` | Sees all patients and appointments, adds patients and books appointments. Cannot see medical records |
| Patient | `patient` | `patient123` | Sees only own record, own appointments, own medical records and prescriptions. Can book and cancel own appointments |

Two more doctors exist (`doctor2`, `doctor3`, password `doctor123`). New patients can sign up from the **Register** page.

## Features

- Login with username and password (passwords stored hashed with bcrypt, JWT sessions)
- Role-based authorization (admin, doctor, receptionist, patient) enforced on the backend
- Insert, update and delete operations for patients, appointments, medical records, prescriptions and medications
- Appointment booking based on doctor working hours and available time slots
- Medical records with vital signs and ICD-10 codes, prescriptions linked to a medication catalog

## Collections

users, patients, doctors, departments, schedules, appointments, medicalrecords, prescriptions, medications

## Deployment

Deployed on a Linux virtual machine (AWS EC2): **http://56.228.145.111**

## Team

- Muhammet Enes Taş - 24243610047
- Beray Çevikbaş - 24243610010
- Çınar Uzuner - 24243610036