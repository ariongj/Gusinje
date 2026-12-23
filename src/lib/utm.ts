/**
 * Latitude and longitude to metres in a UTM zone (WGS 84, northern half), the
 * grid satellite pictures are cut from. Krüger's series, good to a millimetre
 * within the zone.
 */
export function utm(lat: number, lng: number, zone: number): { x: number; y: number } {
  const rad = Math.PI / 180;
  const n = 1 / 298.257223563 / (2 - 1 / 298.257223563);
  const radius = (6_378_137 / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64);
  const alpha = [n / 2 - (2 * n ** 2) / 3 + (5 * n ** 3) / 16, (13 * n ** 2) / 48 - (3 * n ** 3) / 5, (61 * n ** 3) / 240];
  const e = (2 * Math.sqrt(n)) / (1 + n);
  const s = Math.sin(lat * rad);
  const away = (lng - (zone * 6 - 183)) * rad;
  const t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s));
  const xi = Math.atan2(t, Math.cos(away));
  const eta = Math.atanh(Math.sin(away) / Math.sqrt(1 + t * t));
  let x = eta;
  let y = xi;
  alpha.forEach((a, i) => {
    const k = 2 * (i + 1);
    x += a * Math.cos(k * xi) * Math.sinh(k * eta);
    y += a * Math.sin(k * xi) * Math.cosh(k * eta);
  });
  return { x: 500_000 + 0.9996 * radius * x, y: 0.9996 * radius * y };
}
