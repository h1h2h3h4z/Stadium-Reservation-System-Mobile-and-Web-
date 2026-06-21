import { io } from "socket.io-client";

let socket;
socket = io('http://localhost:3001',{
    autoConnect : false,
    transports: ["websocket"],
}) 

export default socket;