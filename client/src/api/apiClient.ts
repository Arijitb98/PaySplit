import axios from "axios";

const apiClient = axios.create({
  baseURL: "http://localhost:4000/api", // adjust if needed
  headers: {
    "Content-Type": "application/json",
  },
});

export default apiClient;
