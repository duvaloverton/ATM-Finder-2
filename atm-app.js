// Leaflet map setup
const map = L.map('map').setView([39.8283, -98.5795], 4); // Center USA

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '© OpenStreetMap contributors'
}).addTo(map);

// LayerGroup for ATM pins
let atmLayer = L.layerGroup().addTo(map);

async function loadATMsInView() {
  const bounds = map.getBounds();
  const query = `
    [out:json][timeout:25];
    node["amenity"="atm"](${bounds.getSouth()},${bounds.getWest()},${bounds.getNorth()},${bounds.getEast()});
    out;
  `;

  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: query
    });
    const data = await response.json();

    // Clear old pins before adding new ones
    atmLayer.clearLayers();

    data.elements.forEach(atm => {
      const operator = atm.tags.operator || "";
      const brand = atm.tags.brand || "";
      const isFeeFree = /allpoint|moneypass/i.test(operator + brand);

      // Pin-style marker
      const icon = L.icon({
        iconUrl: isFeeFree
          ? "https://maps.google.com/mapfiles/ms/icons/green-dot.png"
          : "https://maps.google.com/mapfiles/ms/icons/blue-dot.png",
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32]
      });

      let popup = `<b>${atm.tags.name || "ATM"}</b><br>Operator: ${operator || "Unknown"}<br>Brand: ${brand || "Generic"}`;
      if (isFeeFree) {
        popup += "<br><span style='color:green'>✅ Possible fee-free ATM (verify in app)</span>";
      }

      L.marker([atm.lat, atm.lon], { icon }).bindPopup(popup).addTo(atmLayer);
    });
  } catch (err) {
    console.error("Error fetching ATMs:", err);
  }
}

// Reload pins when map is moved
map.on("moveend", loadATMsInView);

// Initial load
loadATMsInView();
