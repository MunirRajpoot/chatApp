import axios from "axios";

const http= axios.create({
    baseURL: import.meta.env.VITE_SERVER_URL || "http://localhost:5000"
})
export default http;