// Show/hide sections
function showSection(id) {
    document.querySelectorAll('section').forEach(sec => sec.style.display = 'none');
    document.getElementById(id).style.display = 'block';
}

// Map setup (Leaflet for open-source, better than Google Maps for privacy)
let map = L.map('map').setView([51.505, -0.09], 13);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

let trackMap = L.map('trackMap').setView([51.505, -0.09], 13);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(trackMap);

// Book ride with AI optimization (simple Dijkstra simulation)
function bookRide() {
    const pickup = document.getElementById('pickup').value;
    const dropoff = document.getElementById('dropoff').value;
    const eco = document.getElementById('eco').checked;
    // Simulate AI route: Graph with nodes
    const graph = { A: {B:5, C:10}, B:{D:3}, C:{D:6}, D:{} }; // Example graph
    const shortestPath = dijkstra(graph, 'A', 'D'); // Custom Dijkstra
    document.getElementById('routeInfo').innerText = `Optimized Path: ${shortestPath.path.join('->')} (${shortestPath.distance} km) ${eco ? '(Eco Mode)' : ''}`;
    fetch('/book', {method: 'POST', body: JSON.stringify({pickup, dropoff})}); // Send to server
}

// Dijkstra algorithm (advanced pathfinding, better than basic Uber)
function dijkstra(graph, start, end) {
    let distances = { [start]: 0 };
    let paths = { [start]: [start] };
    let pq = [[0, start]]; // Priority queue
    while (pq.length) {
        let [dist, node] = pq.shift();
        if (node === end) return {distance: dist, path: paths[node]};
        for (let neighbor in graph[node]) {
            let newDist = dist + graph[node][neighbor];
            if (newDist < (distances[neighbor] || Infinity)) {
                distances[neighbor] = newDist;
                paths[neighbor] = [...paths[node], neighbor];
                pq.push([newDist, neighbor]);
                pq.sort((a,b) => a[0] - b[0]);
            }
        }
    }
    return {distance: Infinity, path: []};
}

// Place order
function placeOrder() {
    const store = document.getElementById('store').value;
    const item = document.getElementById('item').value;
    fetch('/order', {method: 'POST', body: JSON.stringify({store, item})});
    // AI recs (simple ML sim: recommend based on past)
    localStorage.setItem('orders', (localStorage.getItem('orders') || '') + item + ',');
    document.getElementById('recs').innerText = `Recommended: ${item.includes('food') ? 'Drink' : 'Accessory'}`;
}

// Track delivery (WebSocket sim for real-time)
const ws = new WebSocket('ws://localhost:8080/track');
ws.onmessage = (event) => {
    const pos = JSON.parse(event.data);
    L.marker([pos.lat, pos.lng]).addTo(trackMap);
    document.getElementById('trackStatus').innerText = `Driver at ${pos.lat}, ${pos.lng}`;
};

// WebRTC for video call (peer-to-peer, advanced privacy)
const peer = new Peer();
navigator.mediaDevices.getUserMedia({video: true, audio: true}).then(stream => {
    document.getElementById('localVideo').srcObject = stream;
});
function videoCall() {
    const driverId = document.getElementById('driverId').value;
    const call = peer.call(driverId, document.getElementById('localVideo').srcObject);
    call.on('stream', stream => document.getElementById('remoteVideo').srcObject = stream);
}
function audioCall() {
    // Similar but audio only
    navigator.mediaDevices.getUserMedia({audio: true}).then(stream => {
        const call = peer.call(document.getElementById('driverId').value, stream);
        call.on('stream', stream => new Audio().srcObject = stream); // Play audio
    });
}

// Payment with mobile money sim and blockchain log
function processPayment() {
    const amount = document.getElementById('amount').value;
    const provider = document.getElementById('provider').value;
    // Simulate API call (in real: use fetch to M-Pesa API)
    fetch('/pay', {method: 'POST', body: JSON.stringify({amount, provider})});
    // Simulated blockchain: Hash log
    const tx = btoa(amount + Date.now()); // Base64 sim hash
    document.getElementById('txLog').innerText = `Tx: ${tx}`;
}

// Login (simple)
document.getElementById('loginBtn').onclick = () => {
    // Fetch users.json, etc.
    fetch('/users').then(res => res.json()).then(users => console.log(users));
};

// Ratings/surge sim
setInterval(() => {
    document.getElementById('ratings').innerText = `Surge: x${Math.random().toFixed(2)} | Avg Rating: 4.8`;
}, 5000);