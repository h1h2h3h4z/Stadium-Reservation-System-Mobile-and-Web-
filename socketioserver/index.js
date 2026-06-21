const http = require("http");
const pool = require('./db')

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Socket server is running");
});

const io = require("socket.io")(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});
const userLocations=[]
const notifications=[]
const connectedUsers = new Map();

io.on("connection", (socket) => {
  console.log("✅ User connected:", socket.id);
  socket.on("updateLocation",(data)=>{
    const index = userLocations.findIndex((user)=>user.userid == data.userid)
    
    if(index !== -1){
      userLocations[index] = data
    }
    else{
      userLocations.push(data)
    }
   console.log('userLocations',userLocations);
   
      io.emit("sendUsersLocationData",userLocations);
    
  })
   socket.on("registerUser", (userId) => {
    connectedUsers.set(socket.id, userId);

    console.log(`👤 Registered user ${userId} with socket ${socket.id}`);
  });

  socket.on('sendNotification',(data)=>{
    notifications.push(data)
    io.emit("sendNotificationsToAdmin",data)
    console.log(notifications);
    
    
  })
 socket.on("disconnect", async () => {
    console.log("❌ User disconnected:", socket.id);

    try {
      const userId = connectedUsers.get(socket.id);

      if (userId) {
        // ✅ Update last login / last seen
        await pool.query(
          `
          UPDATE users
          SET last_login = NOW()
          WHERE user_id = $1
          `,
          [userId]
        );

        console.log(`🕒 Updated last_login for user ${userId}`);

        // Remove from connected users
        connectedUsers.delete(socket.id);
        const indexUserLocation = userLocations.findIndex((user)=>user.userid ==userId)
        if(indexUserLocation !=-1){
          console.log(indexUserLocation);
          
          userLocations.splice(indexUserLocation,1);
          io.emit("sendUsersLocationData",userLocations);

        }
        

      }
    } catch (error) {
      console.log("❌ Disconnect update error:", error);
    }
  });
});

server.listen(3001, "0.0.0.0", () => {
  console.log("🚀 Socket server started on port 3001");
});