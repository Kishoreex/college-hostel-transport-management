
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";

  // Auto-logout when the login token has expired
const originalFetch = window.fetch.bind(window);

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const response = await originalFetch(input, init);

  if (response.status === 401) {
    const headers = new Headers(
      init?.headers ??
      (input instanceof Request ? input.headers : undefined)
    );

    const sentToken = (headers.get("Authorization") || "").startsWith("Bearer ");

    // Only when a logged-in request was rejected (not a wrong-password login)
    if (sentToken && localStorage.getItem("authToken")) {
      localStorage.clear();
      alert("Your session has expired. Please login again.");
      window.location.reload();
    }
  }

  return response;
};

  createRoot(document.getElementById("root")!).render(<App />);
  