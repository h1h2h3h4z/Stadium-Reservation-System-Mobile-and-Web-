const app = require('./app')

 
const PORT = process.env.PORT
console.log('PORT',PORT);

app.listen(PORT || 3000,()=>{
    console.log(`Server Started on server ${PORT}`);
  
})