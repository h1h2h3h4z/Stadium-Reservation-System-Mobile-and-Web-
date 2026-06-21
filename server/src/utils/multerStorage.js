const path = require("path");
const fs = require("fs");
const multer  = require('multer')
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let folder = "uploads/";

    if (file.fieldname === "profileImage") {
      
      folder += "profileImages";
            console.log(folder);

    } else if (file.fieldname === "stadiumImages") {
      folder += "stadiumImages";
    }
    else if (file.fieldname === "proove_image_url") {
      folder += "prooveImages";
    }

    // create folder if not exists
    fs.mkdirSync(folder, { recursive: true });

    cb(null, folder);
  },

  filename: function (req, file, cb) { 
    
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);

    cb(null, file.fieldname + "-" + uniqueName + ext);
  },
});

const upload = multer({ storage });
module.exports = upload;