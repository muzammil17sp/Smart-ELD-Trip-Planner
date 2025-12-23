export async function getCoordinates(address: string) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    address
  )}&format=json&limit=1`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "TruckDriverELD/1.0",
        "Accept": "application/json",
      },
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "Unknown error");
      throw new Error(`Geocoding API error: ${res.status} ${res.statusText}. ${errorText.substring(0, 100)}`);
    }

    const contentType = res.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      const text = await res.text();
      throw new Error(`Invalid response format. Expected JSON but got: ${contentType}`);
    }

    const data = await res.json();

    if (!Array.isArray(data) || data.length === 0) {
      throw new Error(`Address not found: ${address}`);
    }

    const lat = parseFloat(data[0].lat);
    const lon = parseFloat(data[0].lon);

    if (isNaN(lat) || isNaN(lon)) {
      throw new Error(`Invalid coordinates returned for address: ${address}`);
    }

    return [lat, lon] as [number, number];
  } catch (error: any) {
    if (error.message) {
      throw error;
    }
    throw new Error(`Failed to geocode address "${address}": ${error.toString()}`);
  }
}
