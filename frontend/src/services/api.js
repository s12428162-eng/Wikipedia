const API_BASE_URL = "/api";

export async function getData(endpoint, options = {}) {
    const { signal, params = {} } = options;

    const query = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== "") {
            query.set(key, String(value));
        }
    }

    const queryString = query.toString();

    const url = `${API_BASE_URL}${endpoint}${
        queryString ? `?${queryString}` : ""
    }`;

    const response = await fetch(url, {
        method: "GET",
        signal
    });

    if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
    }

    return await response.json();
}