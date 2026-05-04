require('dotenv').config();
const express = require('express');
const Log = require('./logging_middleware/logger');
const vehicleScheduler = require('./vehicle_maintence_scheduler/index');
const priorityInbox = require('./notification_app_be/priority_inbox');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    Log('backend', 'info', 'server', 'root endpoint hit');
    res.json({
        status: 'Backend is running',
        endpoints: {
            vehicleScheduler: '/vehicle-scheduler',
            priorityInbox: '/priority-inbox'
        }
    });
});

app.get('/vehicle-scheduler', async (req, res) => {
    try {
        Log('backend', 'info', 'server', 'vehicle scheduler endpoint hit');
        let result = await vehicleScheduler();
        res.json(result);
    } catch (err) {
        Log('backend', 'error', 'server', `vehicle scheduler failed: ${err.message}`);
        res.status(500).json({ error: err.message });
    }
});

app.get('/priority-inbox', async (req, res) => {
    try {
        Log('backend', 'info', 'server', 'priority inbox endpoint hit');
        let result = await priorityInbox();
        res.json(result);
    } catch (err) {
        Log('backend', 'error', 'server', `priority inbox failed: ${err.message}`);
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    Log('backend', 'info', 'server', `server started on port ${PORT}`);
    console.log(`Server running on http://localhost:${PORT}`);
});
