const {io} = require('socket.io-client');
const socket = io("http://localhost:3001"); // Your server URL
socket.on("connect", () => {
  console.log("Connected to socket server!", socket.id);
});
module.exports = socket;