import { AuthenticationContext } from "./authProvider";
import GlobalLoader from "../components/loader";
import { useContext } from "react";
import { Navigate } from "react-router-dom";


export default function AuthenticatedPages({children}){
    const {isAuthenticated, loading} = useContext(AuthenticationContext);

    if (loading){
        return <GlobalLoader/>;
    }

    if (isAuthenticated){
        return <Navigate to="/dashboard-me"  replace  />
    }
    
    return children;
}