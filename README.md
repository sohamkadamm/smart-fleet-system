# AI-Based Smart Fleet Management System

A web platform for small and medium Indian transport companies. It brings vehicles, drivers, trips, fuel and maintenance into one place, and uses AI for two decisions: **which truck should go where** (route optimisation) and **which truck is likely to break down** (predictive maintenance).

Built with **FastAPI + SQLAlchemy** (backend), **React + Tailwind CSS + Leaflet** (frontend), **Google OR-Tools** (route optimisation), **scikit-learn** (breakdown prediction) and **OSRM / OpenStreetMap** (real road distances).

---

## What it does

| Screen | What you can do |
| :--- | :--- |
| **Overview** | Fleet status at a glance: active trips, late trips (each links to the trip), alerts |
| **Vehicles** | Vehicle registry: payload, fuel type, insurance and PUC dates |
| **Trips** | Schedule, start, deliver or cancel trips; road distance and arrival time come from the real road route |
| **Route Planner** | Give delivery stops and their loads; the optimiser picks which truck serves which stop and in what order |
| **Drivers** | Driver profiles, licence validity, performance score |
| **Maintenance** | Service history plus each vehicle's AI breakdown-risk score |
| **Fuel** | Refill logs and km/L efficiency; unusually poor efficiency raises an alert for managers (drivers see only their own entries) |
| **Reports** | CSV / JSON exports |

### Roles
- **Admin**: manages user accounts and has access to everything.
- **Fleet manager**: dispatch, route planner, analytics, reports.
- **Driver**: sees only their own trips and fuel entries.

Public sign-up always creates a driver account, so nobody can make themselves an admin.

### Business rules (checked on the server, not just in the browser)
- Trip states: `SCHEDULED → IN_TRANSIT → DELIVERED`, or `SCHEDULED → CANCELLED`. Any other change is rejected.
- A trip is refused if the load is heavier than the truck's payload, if the truck or driver is already booked, or if the driver's licence has expired.
- A delivery counts as on time only if it arrives at or before its estimated arrival.
- Vehicles and drivers are deactivated, not deleted, so their history is kept.

---

## The two AI parts

### 1. Route optimisation (Google OR-Tools)
- Solves the **capacitated vehicle routing problem**: several stops, each with a load, and trucks with limited capacity.
- OR-Tools builds a first plan, then improves it with **guided local search** for up to 2 seconds.
- Every plan is compared with a **greedy nearest-stop baseline**, which is roughly how a human dispatcher would plan.
- The planner shows the km saved and an estimate of the diesel, ₹ cost and CO₂ saved.
  - Fuel use is estimated at 0.27 L per km (a loaded heavy truck).
  - CO₂ is 2.68 kg per litre of diesel.
  - These are estimates, and every truck is treated as diesel.
- **Result:** on 40 test cases across the 8 freight hubs, OR-Tools cut total distance by **13.1% on average** compared with the greedy baseline.

### 2. Breakdown prediction (scikit-learn random forest)
- Predicts whether a vehicle is likely to fail in the next 30 days, using 7 features: km and days since last service, vehicle age, past emergency repairs, repair cost, average daily km, and air-pressure ratio.
- Trained on **10,000 synthetic records** modelled on the Scania APS failure benchmark, and scored with Scania's cost rule (a missed breakdown costs 50 times more than an unnecessary inspection).
- Results on 2,000 test vehicles:

| Model | Accuracy | Recall | ROC-AUC | Scania cost (lower is better) |
| :--- | :--- | :--- | :--- | :--- |
| Dummy baseline | 70.6% | 15.8% | 0.49 | 151,900 |
| Logistic regression | 72.6% | 71.2% | 0.797 | **55,460** |
| Random forest (used in the app) | 79.9% | 56.5% | 0.788 | 79,490 |

- Logistic regression has the lower cost. We report that rather than hide it: the synthetic data follows a logistic formula, so a linear model already fits it well.
- In the app, vehicles are **ranked by risk**, so the workshop can inspect the riskiest ones first.

### Road distances (OSRM)
- Trip distances come from **OSRM** running on **OpenStreetMap** road data, not straight lines.
- Truck travel time = car travel time × 1.30.
- Each route is fetched once and saved in the database.
- If OSRM can't be reached, the app uses straight-line distance × 1.25 and marks the result as an estimate.
- Freight hubs: Mumbai (JNPT Port), Pune (Chakan), Delhi NCR, Bengaluru, Chennai, Hyderabad, Ahmedabad, Kolkata.

### Honest limitations
- The breakdown model is trained on **synthetic** data; real fleet records are the next step.
- GPS tracking is **simulated** (the truck moves along its road route by elapsed time), and the screen says so.
- Fuel and CO₂ figures are estimates; electric and CNG trucks are not yet treated differently.

---

## How to run

### Option A: one click (Windows)
Double-click `run_all.bat`.

On the first run it creates `backend\.env` from `.env.example` and loads the demo data. This needs internet for `pip install`.

### Option B: manually

**Backend (FastAPI)**
```powershell
cd backend
python -m pip install -r requirements.txt
copy .env.example .env     # first time only; change SECRET_KEY for any real deployment
python seed.py             # creates tables and demo data (skips if data already exists)
python run.py
```
- API: http://localhost:8000
- Interactive API docs: http://localhost:8000/docs
- Reset the demo data: `python seed.py --reset`

**Frontend (React)**
```powershell
cd frontend
npm install
npm run dev
```
- Web app: http://localhost:5173

---

## Demo accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@fleet.com` | `Admin@123` |
| Fleet manager | `manager@fleet.com` | `Manager@123` |
| Driver (Rajesh Kumar) | `driver@fleet.com` | `Driver@123` |

All 16 demo drivers use the password `Driver@123`.

---

## Tests

44 automated backend tests cover:
- role restrictions
- trip state rules and double-booking
- late deliveries
- soft deletes
- notifications scoped by role
- the routing cache
- driver-only fuel visibility
- the AI endpoints

```powershell
cd backend
$env:DATABASE_URL = "sqlite:///./test_fleet.db"   # keep tests away from the demo database
python test_all_modules.py -v
Remove-Item Env:DATABASE_URL
```
The tests create and edit records, so never run them against the `fleet.db` you demo from.

---

## Team

Guide: **Prof. (Dr.) Shailaja Uke**, Department of Computer Engineering, Vishwakarma Institute of Technology, Pune

| Roll no. | Member | Contribution |
| :--- | :--- | :--- |
| 2 | Soham Kadam | AI route optimisation (OR-Tools), OSRM road routing, trips and route planner |
| 6 | Sanyukta Kakade | ML breakdown-prediction model: features, training and model comparison; test suite |
| 25 | Kapeesh Sharma | Backend architecture (FastAPI), JWT sign-in and role-based security, React frontend and map views |
| 48 | Manas Kawtikwar | Fuel log with anomaly detection, maintenance and service history, compliance alerts, reports and exports |
