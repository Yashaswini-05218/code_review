import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

const API_URL = "http://localhost:5000/api/auth";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("devreview_user")) || null;
        } catch {
            return null;
        }
    });

    const [token, setToken] = useState(
        () => localStorage.getItem("devreview_token") || null
    );

    const [loading, setLoading] = useState(false);

    const saveAuth = (data) => {
        localStorage.setItem("devreview_token", data.token);
        localStorage.setItem("devreview_user", JSON.stringify(data.user));

        setToken(data.token);
        setUser(data.user);
    };

    const signup = async (name, email, password) => {
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/signup`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Signup failed");
            }

            saveAuth(data);
            return data;
        } finally {
            setLoading(false);
        }
    };

    const signin = async (email, password) => {
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/signin`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Signin failed");
            }

            saveAuth(data);
            return data;
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        localStorage.removeItem("devreview_token");
        localStorage.removeItem("devreview_user");

        setUser(null);
        setToken(null);
    };

    return (
        <AuthContext.Provider
            value={{ user, token, loading, signup, signin, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}