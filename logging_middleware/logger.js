require('dotenv').config();
const gettoken = require('../token');

async function Log(stack, level, package, message) {
    try {
        let payload = {
            stack: stack,
            level: level,
            package: package,
            message: message
        }
        let token = await gettoken();
        await fetch('http://20.207.122.201/evaluation-service/logs', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        })
    } catch (err) {
        console.error("Logger error:", err.message);
    }
}

module.exports = Log
