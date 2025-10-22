import axios from "axios";

/**
 * Récupère les mesures de sondes et les trie (récent -> ancien)
 * @async
 * @function fetchSondes
 * @returns {Promise<Array<{
 *     _id:string, device_id:string, haut:number|string, type?:string,
 *     volt?:string|number, received_at:string, inserted_at?:string
 * }>>} Tableau de mesures.
 * @example
 * const rows = await fetchSondes();
 * console.log(rows[0].device_id);
 */
export async function fetchSondes() {

    const res = await axios.get(`${import.meta.env.VITE_DATABASE_URL}/api/sondes`, {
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
