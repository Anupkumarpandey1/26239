require('dotenv').config();
const Log = require('../logging_middleware/logger')
const gettoken = require('../token');

async function run() {
    Log('backend', 'info', 'service', 'fetching depots and vehicles')

    let token = await gettoken();
    let headers = {
        'Authorization': `Bearer ${token}`
    };

    let res1 = await fetch('http://20.207.122.201/evaluation-service/depots', { headers })
    let data1 = await res1.json()
    if (!res1.ok) {
        Log('backend', 'error', 'vehicle_scheduling', `Error fetching depots: ${JSON.stringify(data1)}`);
        return { error: 'Failed to fetch depots' };
    }
    let depots = data1.depots

    let res2 = await fetch('http://20.207.122.201/evaluation-service/vehicles', { headers })
    let data2 = await res2.json()
    if (!res2.ok) {
        Log('backend', 'error', 'vehicle_scheduling', `Error fetching vehicles: ${JSON.stringify(data2)}`);
        return { error: 'Failed to fetch vehicles' };
    }
    let vehicles = data2.vehicles

    let result = {}

    for (let i = 0; i < depots.length; i++) {
        let d = depots[i]
        let cap = d.MechanicHours
        let id = d.ID

        let n = vehicles.length
        let dp = []
        for (let j = 0; j <= n; j++) {
            dp[j] = []
            for (let c = 0; c <= cap; c++) {
                dp[j][c] = 0
            }
        }

        for (let j = 1; j <= n; j++) {
            let v = vehicles[j - 1]
            let w = v.Duration
            let val = v.Impact

            for (let c = 0; c <= cap; c++) {
                if (w <= c) {
                    if (dp[j - 1][c - w] + val > dp[j - 1][c]) {
                        dp[j][c] = dp[j - 1][c - w] + val
                    } else {
                        dp[j][c] = dp[j - 1][c]
                    }
                } else {
                    dp[j][c] = dp[j - 1][c]
                }
            }
        }

        let cur = cap
        let chosen = []
        let used = new Set()
        for (let j = n; j > 0; j--) {
            if (dp[j][cur] !== dp[j - 1][cur]) {
                let v = vehicles[j - 1]
                chosen.push(v.TaskID)
                used.add(v.TaskID)
                cur -= v.Duration
            }
        }

        let next_vehicles = []
        for (let k = 0; k < vehicles.length; k++) {
            if (!used.has(vehicles[k].TaskID)) {
                next_vehicles.push(vehicles[k])
            }
        }
        vehicles = next_vehicles

        result[id] = chosen
    }

    Log('backend', 'info', 'service', 'finished scheduling')
    return result;
}

if (require.main === module) {
    run().then(r => console.log(JSON.stringify(r, null, 2)));
}

module.exports = run;
