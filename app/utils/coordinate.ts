export async function getCoordinates(address: string) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    address
  )}&format=json&limit=1`;

  const res = await fetch(url);
  const data = await res.json();

  if (data.length === 0) throw new Error(`Address not found: ${address}`);

  return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
}
