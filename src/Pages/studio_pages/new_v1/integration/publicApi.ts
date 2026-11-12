import axios from "axios";

/**
 * The axios client for the public 360° share page, which clients open WITHOUT signing in.
 * TODO (check imports only): set the base URL your role clients use (for example import.meta.env.VITE_API_URL + "/api"),
 * and make sure GET /api/studio/shared/:shareToken is not behind your auth middleware.
 */

export const STUDIO_PUBLIC_API_BASE_URL = `${import.meta.env.VITE_API_URL}/api`;

export const studioPublicApi = axios.create({ baseURL: STUDIO_PUBLIC_API_BASE_URL, withCredentials: false });
