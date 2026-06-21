import { Link } from "react-router-dom";
export const NotFoundPage = () => {
    return ( <><h1>Page Not Found</h1><p>The page you are looking for does not exist.</p>
    <button><Link to="/dashboard">Go Back to Home</Link></button>
    </> );
}
export default NotFoundPage;