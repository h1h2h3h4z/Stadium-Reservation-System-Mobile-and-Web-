class UserColumns {
  static USER_ID = "user_id";
  static NAME = "name";
  static EMAIL = "email";
  static PHONE = "phone";
  static PASSWORD = "password";
  static ROLE = "role";
  static PROFILE_IMAGE = "profile_image";
  static IS_VERIFIED = "is_verified";
  static STATUS = "status";
  static LAST_LOGIN = "last_login";
  static CREATED_AT = "created_at";

  static CREATETABLE = `
    CREATE TABLE IF NOT EXISTS users (
      ${UserColumns.USER_ID} VARCHAR(50) PRIMARY KEY,
      ${UserColumns.NAME} VARCHAR(100) NOT NULL,
      ${UserColumns.EMAIL} VARCHAR(150) NOT NULL UNIQUE,
      ${UserColumns.PHONE} VARCHAR(20) NOT NULL UNIQUE,
      ${UserColumns.PASSWORD} VARCHAR(255) NOT NULL,
      ${UserColumns.ROLE} VARCHAR(20) NOT NULL DEFAULT 'player' CHECK (${UserColumns.ROLE} IN ('super_admin', 'stadium_admin', 'player')),
      ${UserColumns.PROFILE_IMAGE} TEXT,
      ${UserColumns.IS_VERIFIED} BOOLEAN DEFAULT FALSE,
      ${UserColumns.STATUS} VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (${UserColumns.STATUS} IN ('active', 'inactive', 'banned')),
      ${UserColumns.LAST_LOGIN} TIMESTAMP NULL,
      ${UserColumns.CREATED_AT} TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
}
module.exports = UserColumns;
