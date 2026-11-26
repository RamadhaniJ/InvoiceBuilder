import { createContext,  useEffect,  useState } from "react";
import api from "./apisPage";
import { useNavigate } from "react-router-dom";

export const AuthenticationContext = createContext()

export default function AuthenticationProvider({children}) {

    const [required_fields_ok, setRequiredFieldsOk] = useState(null);
    const [userEmail, setUserEmail] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();

    const authenticate = async ()=>{
        try{
            const resp = await api.get("users/check/auth/user/");
            if (resp.status === 200){
                setIsAuthenticated(true);
                setUserEmail(resp.data?.user.email);
                setRequiredFieldsOk(resp.data?.user?.required_fields_ok);
                return resp.data.user;
            }
        }catch(error){
            console.log(error);
            setIsAuthenticated(false);
            setUserEmail(null);
            setRequiredFieldsOk(null);
        }finally{
            setLoading(false);
        }
    }

    useEffect(()=>{
        authenticate();
    },[]);

    const Logout = async ()=>{
        try{
            const resp = await api.post("...");
        }catch(error){
            navigate("/", {replace : true})
        }
        setRequiredFieldsOk(null);
        setUserEmail(null);
        setIsAuthenticated(false);
        navigate("/", {replace: true})
    }

    return(
        <AuthenticationContext.Provider value={{isAuthenticated, required_fields_ok, userEmail, loading, Logout, refreshAuth: authenticate}} >
            {children}
        </AuthenticationContext.Provider>
    )
    
}