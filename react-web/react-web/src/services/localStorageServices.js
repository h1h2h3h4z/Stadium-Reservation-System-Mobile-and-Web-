const TOKEN_KEY ="token";
const API_HOST="http://localhost:3000/"
class LocalStorageServices {
    getApiHost(){
        return API_HOST;
    }
    setToken(token) {
        localStorage.setItem(TOKEN_KEY, token);
    }
    getToken(){
        return localStorage.getItem(TOKEN_KEY);
    }
    removeToken(){
        localStorage.removeItem(TOKEN_KEY);
    }
  

}
export default new LocalStorageServices;