const KEY = "bubblelab_demo_session";

export function getDemoSessionId(): string {
  if (typeof window === "undefined") return "anonymous";
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}

export function demoSessionHeaders(): HeadersInit {
  return { "X-Demo-Session": getDemoSessionId() };
}