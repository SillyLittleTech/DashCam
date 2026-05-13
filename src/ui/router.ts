export type Route =
  | { kind: "dashboard" }
  | { kind: "outlet"; outletId: string };

function parseHashParams(): URLSearchParams {
  const raw = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
  const idx = raw.indexOf("?");
  const query = idx >= 0 ? raw.slice(idx + 1) : "";
  return new URLSearchParams(query);
}

export function getRoute(): Route {
  const raw = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
  const path = raw.split("?")[0] || "";
  const parts = path.split("/").filter(Boolean);
  if (parts[0] === "outlet") {
    const params = parseHashParams();
    const outletId = params.get("id");
    if (outletId) return { kind: "outlet", outletId };
  }
  return { kind: "dashboard" };
}

