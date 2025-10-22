import axios from "axios";

/**
 * Retourne un tableau d'entrées "toilette" (toutes devices confondues).
 * @returns {Array/JSON}
 */
export async function fetchToilettes() {

    const res = await axios.get(`${import.meta.env.VITE_DATABASE_URL}/api/toilettes`, {
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
    });

    const items = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
            ? res.data
            : [];

    // Tri : plus récentes d'abord
    return items.sort((a, b) => new Date(b.received_at) - new Date(a.received_at));
}
