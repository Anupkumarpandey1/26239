# 26239

Backend microservices for the placement assessment.

## Deployed Link
**Live URL:** https://two6239.onrender.com/

### Endpoints
- `GET /` — Health check
- `GET /vehicle-scheduler` — Returns optimized vehicle maintenance schedule
- `GET /priority-inbox` — Returns top 10 priority notifications

## Folder Structure
```
├── logging_middleware/          # Reusable logging middleware
├── vehicle_maintence_scheduler/ # Knapsack-based vehicle scheduling
├── notification_app_be/         # Priority inbox notification filtering
├── notification_system_design.md # System design responses (Stages 1-6)
├── token.js                     # Auth token helper
├── server.js                    # Express server (combines all services)
└── .env                         # Environment variables (not committed)
```

## Setup
```bash
npm install
```

Create a `.env` file in the root with the following keys:
```env
EMAIL=your_email
NAME=your_name
ROLL_NO=your_roll_no
ACCESS_CODE=your_access_code
CLIENT_ID=your_client_id
CLIENT_SECRET=your_client_secret
```

## How to Test

### Option 1: Run scripts directly
```bash
node vehicle_maintence_scheduler/index.js
node notification_app_be/priority_inbox.js
```

### Option 2: Run Express server
```bash
npm start
```
Then open in browser or Postman:
- `http://localhost:3000/` — Health check
- `http://localhost:3000/vehicle-scheduler` — Returns optimized vehicle schedule
- `http://localhost:3000/priority-inbox` — Returns top 10 priority notifications

## Deployment
Deployed on Render as a **Web Service**:
- **Build Command:** `npm install`
- **Start Command:** `node server.js`
- Environment variables configured in Render settings.
