require('dotenv').config();
const Log = require('../logging_middleware/logger')
const gettoken = require('../token');

async function run() {
    Log('backend', 'info', 'service', 'fetching priority inbox notifications')

    let token = await gettoken();
    let res = await fetch('http://20.207.122.201/evaluation-service/notifications', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    let data = await res.json()
    
    if (!res.ok) {
        Log('backend', 'error', 'priority_inbox', `Error fetching notifications: ${JSON.stringify(data)}`);
        return { error: 'Failed to fetch notifications' };
    }

    let arr = data.notifications

    let weights = {
        'Placement': 3,
        'Result': 2,
        'Event': 1
    }

    arr.sort((a, b) => {
        let wa = weights[a.Type] || 0
        let wb = weights[b.Type] || 0
        
        if (wa !== wb) {
            return wb - wa
        }

        let ta = new Date(a.Timestamp).getTime()
        let tb = new Date(b.Timestamp).getTime()
        return tb - ta
    })

    let top = arr.slice(0, 10)
    
    Log('backend', 'info', 'service', 'priority inbox sorted')
    return top;
}

if (require.main === module) {
    run().then(r => console.log(JSON.stringify(r, null, 2)));
}

module.exports = run;
