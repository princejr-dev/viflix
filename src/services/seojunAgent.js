import { auth } from "../config/firebase";
import { createSeojunAgentService } from "./seojunAgentCore";

export const seojunAgent = createSeojunAgentService({
  baseUrl: import.meta.env.VITE_SEOJUN_API_URL,
  getCurrentUser: () => auth.currentUser,
});
