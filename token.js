require('dotenv').config();
const axios = require('axios');

const gettoken = async () => {
    const data = {
        "email": process.env.EMAIL,
        "name": process.env.NAME,
        "rollNo": process.env.ROLL_NO,
        "accessCode": process.env.ACCESS_CODE,
        "clientID": process.env.CLIENT_ID,
        "clientSecret": process.env.CLIENT_SECRET
    };
    try {
        const response = await axios.post("http://20.207.122.201/evaluation-service/auth", data);
        return response.data.access_token;
    } catch (error) {
        console.error("Error fetching token:", error.message);
        throw error;
    }
};

module.exports = gettoken;