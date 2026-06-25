// =========================
// KASIBUKKIE APP.JS
// =========================

// Selected Role
let selectedRole = "client";

// =========================
// SELECT ROLE
// =========================
function selectRole(role){

    selectedRole = role;

    const cards = document.querySelectorAll(".role-card");

    cards.forEach(card=>{
        card.classList.remove("active");
    });

    document.getElementById(role + "-card").classList.add("active");
}

// =========================
// REGISTER USER
// =========================
function registerUser(){

    const fullName = document.getElementById("fullname").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;

    if(fullName === "" || email === "" || phone === "" || password === ""){
        alert("Please fill in all fields.");
        return;
    }

    let users = JSON.parse(localStorage.getItem("kasibukkie_users")) || [];

    const existingUser = users.find(user => user.email === email);

    if(existingUser){
        alert("Email already registered.");
        return;
    }

    const newUser = {
        id: Date.now(),
        fullname: fullName,
        email: email,
        phone: phone,
        password: password,
        role: selectedRole,
        createdAt: new Date().toLocaleDateString()
    };

    users.push(newUser);

    localStorage.setItem(
        "kasibukkie_users",
        JSON.stringify(users)
    );

    alert("Registration successful!");

    window.location.href = "login.html";
}

// =========================
// LOGIN USER
// =========================
function loginUser(){

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    let users = JSON.parse(localStorage.getItem("kasibukkie_users")) || [];

    const user = users.find(
        u => u.email === email && u.password === password
    );

    if(!user){
        alert("Invalid email or password.");
        return;
    }

    localStorage.setItem(
        "kasibukkie_current_user",
        JSON.stringify(user)
    );

    alert("Login successful!");

    if(user.role === "client"){
        window.location.href = "client-dashboard.html";
    }
    else{
        window.location.href = "driver-dashboard.html";
    }
}

// =========================
// CHECK LOGIN
// =========================
function checkLogin(requiredRole = null){

    const user = JSON.parse(
        localStorage.getItem("kasibukkie_current_user")
    );

    if(!user){
        window.location.href = "login.html";
        return;
    }

    if(requiredRole && user.role !== requiredRole){

        if(user.role === "admin"){
    window.location.href = "admin.html";
}
else if(user.role === "client"){
    window.location.href = "client-dashboard.html";
}
else{
    window.location.href = "driver-dashboard.html";
}

        return;
    }
}

// =========================
// LOGOUT
// =========================
function logout(){

    localStorage.removeItem(
        "kasibukkie_current_user"
    );

    window.location.href = "login.html";
}

// =========================
// DISPLAY USER INFO
// =========================


// =========================
// CREATE BOOKING (with payment)
// =========================
function createBooking(){
  let currentUser = JSON.parse(localStorage.getItem("kasibukkie_current_user"));

  let booking = {
    bookingId: Date.now().toString(),
    customer: currentUser.fullname,
    pickup: document.getElementById("pickup").value,
    dropoff: document.getElementById("dropoff").value,
    vehicle: document.getElementById("vehicle").value,
    payment: document.getElementById("payment").value,
    status: "Pending",
    driver: "Not Assigned"
  };

  let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
  bookings.push(booking);
  localStorage.setItem("kasibukkie_bookings", JSON.stringify(bookings));

  // Get client location and show available drivers popup
  getClientLocation(loc => {
    showNearbyDrivers(loc, booking);
  });
}


// =========================
// CANCEL BOOKING
// =========================
function cancelBooking(bookingId){
    let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
    const booking = bookings.find(b => b.bookingId === bookingId);
    if(!booking) return;

    if(booking.status === "Delivered"){
        alert("You cannot cancel a completed booking.");
        return;
    }

    booking.status = "Cancelled";
    localStorage.setItem("kasibukkie_bookings", JSON.stringify(bookings));
    alert("Booking cancelled.");
    loadBookings();
}


// =========================
// LOAD BOOKINGS (with history)
// =========================
function loadBookings(){
    const tableBody = document.getElementById("bookings-table");
    if(!tableBody) return;

    const currentUser = JSON.parse(localStorage.getItem("kasibukkie_current_user"));
    let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];

    tableBody.innerHTML = "";

    let pending = bookings.filter(b => b.customerEmail === currentUser.email && b.status === "Pending");
    let active = bookings.filter(b => b.customerEmail === currentUser.email && (b.status === "Accepted" || b.status === "On Route"));
    let delivered = bookings.filter(b => b.customerEmail === currentUser.email && b.status === "Delivered");
    let cancelled = bookings.filter(b => b.customerEmail === currentUser.email && b.status === "Cancelled");

    function renderSection(title, list){
        if(list.length > 0){
            tableBody.innerHTML += `<tr><td colspan="8" style="font-weight:bold; text-align:center;">${title}</td></tr>`;
            list.forEach(booking => {
                let action = "";
                if(booking.status === "Pending"){
                    action = `<button class="btn btn-red" onclick="cancelBooking('${booking.bookingId}')">Cancel</button>`;
                } else if(booking.status === "Delivered"){
                    action = "Completed ✅";
                } else if(booking.status === "Cancelled"){
                    action = "Cancelled ❌";
                } else {
                    action = "In Progress...";
                }

                tableBody.innerHTML += `
                <tr>
                    <td>${booking.bookingId}</td>
                    <td>${booking.pickup}</td>
                    <td>${booking.dropoff}</td>
                    <td>${booking.vehicle}</td>
                    <td>${booking.status}</td>
                    <td>${booking.driver}</td>
                    <td>${booking.payment}</td>
                    <td>${action}</td>
                </tr>
                `;
            });
        }
    }

    renderSection("Pending Bookings", pending);
    renderSection("Active Bookings", active);
    renderSection("Delivered Bookings", delivered);
    renderSection("Cancelled Bookings", cancelled);
}

// =========================
// GET CLIENT LOCATION
// =========================
function getClientLocation(callback){
  if(navigator.geolocation){
    navigator.geolocation.getCurrentPosition(pos => {
      callback({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude
      });
    });
  } else {
    alert("Geolocation not supported.");
  }
}


// =========================
// CALCULATE DISTANCE (Haversine)
// =========================
function calculateDistance(loc1, loc2){
  const R = 6371; // km
  const dLat = (loc2.lat - loc1.lat) * Math.PI/180;
  const dLng = (loc2.lng - loc1.lng) * Math.PI/180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(loc1.lat * Math.PI/180) * Math.cos(loc2.lat * Math.PI/180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}


// =========================
// SHOW NEARBY DRIVERS
// =========================
function showNearbyDrivers(clientLoc, booking){
  let users = JSON.parse(localStorage.getItem("kasibukkie_users")) || [];
  let drivers = users.filter(u => u.role === "driver" && u.online);

  // Sort by distance
  drivers.forEach(d => {
    d.distance = calculateDistance(clientLoc, d.location);
  });
  drivers.sort((a,b) => a.distance - b.distance);

  // Build popup
  let popup = `
    <div id="nearby-popup" class="popup">
      <h3>Select Nearby Driver</h3>
      <ul>
        ${drivers.map(d => `
          <li>
            ${d.fullname} (${d.vehicle.model}, ${d.vehicle.color}, ${d.vehicle.plate}) 
            - ${d.distance.toFixed(1)} km away
            <button class="btn btn-blue" onclick="confirmDriver('${booking.bookingId}', '${d.fullname}')">Select</button>
          </li>
        `).join("")}
      </ul>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", popup);
}
function getAvailableDrivers(){
  let users = JSON.parse(localStorage.getItem("kasibukkie_users")) || [];
  let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];

  // Drivers with active jobs (Accepted, On Route, Pending)
  let busyDrivers = bookings
    .filter(b => ["Accepted","On Route","Pending"].includes(b.status))
    .map(b => b.driver);

  // Available drivers = online drivers not in busy list
  return users.filter(u => 
    u.role === "driver" && 
    u.online && 
    !busyDrivers.includes(u.fullname)
  );
}

function showNearbyDrivers(clientLoc, booking){
  let drivers = getAvailableDrivers();

  // Calculate distance for each driver
  drivers.forEach(d => {
    d.distance = calculateDistance(clientLoc, d.location);
  });
  drivers.sort((a,b) => a.distance - b.distance);

  if(drivers.length === 0){
    alert("No available drivers nearby. Please try again later.");
    return;
  }

  let popup = `
    <div id="nearby-popup" class="popup">
      <h3>Select Nearby Driver</h3>
      <ul>
        ${drivers.map(d => `
          <li>
            ${d.fullname} (${d.vehicle.model}, ${d.vehicle.color}, ${d.vehicle.plate}) 
            - ${d.distance.toFixed(1)} km away
            <button class="btn btn-blue" onclick="confirmDriver('${booking.bookingId}', '${d.fullname}')">Select</button>
          </li>
        `).join("")}
      </ul>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", popup);
}

function confirmDriver(bookingId, driverName){
  let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
  const booking = bookings.find(b => b.bookingId === bookingId);
  if(!booking) return;

  booking.driver = driverName;
  booking.status = "Accepted";

  localStorage.setItem("kasibukkie_bookings", JSON.stringify(bookings));

  alert(`Driver ${driverName} assigned to booking ${bookingId}`);
  document.getElementById("nearby-popup").remove();

  // Update driver dashboard jobs
  loadDriverJobs();
}


// =========================
// DRIVER JOBS (Fixed)
// =========================
function loadDriverJobs(){
    const jobsTable = document.getElementById("jobs-table");
    if(!jobsTable) return;

    const currentUser = JSON.parse(localStorage.getItem("kasibukkie_current_user"));
    let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
    jobsTable.innerHTML = "";

    // Show only jobs assigned to this driver
    bookings
      .filter(job => job.driver === currentUser.fullname)
      .forEach(job => {
        let action = "";

        if(job.status === "Accepted"){
            action = `<button class="btn btn-blue" onclick="updateJobStatus('${job.bookingId}', 'On Route')">On Route</button>`;
        } else if(job.status === "On Route"){
            action = `
                <button class="btn btn-green" onclick="updateJobStatus('${job.bookingId}', 'Delivered')">Delivered</button>
               <button class="btn btn-dark" onclick="navigateToTrip('${job.bookingId}')">Navigate</button>

            `;
        } else if(job.status === "Delivered"){
            action = "Completed ✅";
        } else if(job.status === "Rejected"){
            action = "Rejected ❌";
        }

        jobsTable.innerHTML += `
        <tr>
            <td>${job.bookingId}</td>
            <td>${job.pickup}</td>
            <td>${job.dropoff}</td>
            <td>${job.vehicle}</td>
            <td>${job.status}</td>
            <td>${action}</td>
        </tr>
        `;
    });
}
function confirmDriver(bookingId, driverName){
  let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
  const booking = bookings.find(b => b.bookingId === bookingId);
  if(!booking) return;

  booking.driver = driverName;
  booking.status = "Accepted";

  localStorage.setItem("kasibukkie_bookings", JSON.stringify(bookings));

  alert(`Driver ${driverName} assigned to booking ${bookingId}`);
  document.getElementById("nearby-popup").remove();

  // Update driver dashboard jobs
  loadDriverJobs();
}






// =========================
// ADMIN USERS
// =========================
function loadUsers(){

    const usersTable =
    document.getElementById("users-table");

    if(!usersTable) return;

    let users =
    JSON.parse(
        localStorage.getItem("kasibukkie_users")
    ) || [];

    usersTable.innerHTML = "";

    users.forEach(user => {

        usersTable.innerHTML += `
        <tr>
            <td>${user.fullname}</td>
            <td>${user.email}</td>
            <td>${user.phone}</td>
            <td>${user.role}</td>
        </tr>
        `;
    });
}

// =========================
// PAGE LOAD
// =========================
// =========================
// PAGE LOAD (Fixed)
// =========================
window.onload = function(){
    if(document.getElementById("bookings-table")) loadBookings();
    if(document.getElementById("nearby-drivers")) showNearbyDrivers();
    if(document.getElementById("jobs-table")) loadDriverJobs();
    if(document.getElementById("users-table")) loadUsers();
    if(document.getElementById("admin-bookings-table")) loadAdminBookings();
};

function checkAdmin(){

    const user = JSON.parse(
        localStorage.getItem("kasibukkie_current_user")
    );

    if(!user){
        alert("Access denied.");
        window.location.href = "login.html";
        return;
    }

    if(user.email !== "admin@kasibukkie.co.za"){
        alert("Admin access only.");
        window.location.href = "index.html";
    }
}

function acceptJob(bookingId){

    const currentUser = JSON.parse(
        localStorage.getItem("kasibukkie_current_user")
    );

    let bookings = JSON.parse(
        localStorage.getItem("kasibukkie_bookings")
    ) || [];

    const booking = bookings.find(
        b => b.bookingId === bookingId
    );

    if(!booking){
        return;
    }

    booking.status = "Accepted";

    booking.driver = currentUser.fullname;

    localStorage.setItem(
        "kasibukkie_bookings",
        JSON.stringify(bookings)
    );

    alert("Job accepted successfully!");

    loadDriverJobs();
}

//==addon features
function rejectJob(bookingId) {
    let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
    const booking = bookings.find(b => b.bookingId === bookingId);
    if (!booking) return;

    booking.status = "Rejected";
    localStorage.setItem("kasibukkie_bookings", JSON.stringify(bookings));
    alert("Job rejected.");
    loadDriverJobs();
}

function updateJobStatus(bookingId, newStatus) {
    let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
    const booking = bookings.find(b => b.bookingId === bookingId);
    if (!booking) return;

    booking.status = newStatus;
    localStorage.setItem("kasibukkie_bookings", JSON.stringify(bookings));
    alert(`Job marked as ${newStatus}`);
    loadDriverJobs();
}

function navigateTo(pickup, dropoff) {
    const url = `https://www.google.com/maps/dir/${encodeURIComponent(pickup)}/${encodeURIComponent(dropoff)}`;
    window.open(url, "_blank");
}
// =========================
// ADMIN BOOKINGS
// =========================
function loadAdminBookings(){
  let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
  let bookingsTable = document.getElementById("admin-bookings-table");
  bookingsTable.innerHTML = "";

  bookings.forEach(booking => {
    bookingsTable.innerHTML += `
      <tr>
        <td>${booking.bookingId}</td>
        <td>${booking.customer}</td>
        <td>${booking.pickup}</td>
        <td>${booking.dropoff}</td>
        <td>${booking.vehicle}</td>
        <td>${booking.status}</td>
        <td>${booking.driver}</td>
        <td>${booking.payment}</td>
      </tr>
    `;
  });
}


// =========================
// ASSIGN DRIVER
// =========================
function assignDriver(bookingId, driverName){
    let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
    const booking = bookings.find(b => b.bookingId === bookingId);
    if(!booking) return;

    booking.driver = driverName;
    booking.status = driverName === "Not Assigned" ? "Pending" : "Accepted";

    localStorage.setItem("kasibukkie_bookings", JSON.stringify(bookings));
    alert(`Driver ${driverName} assigned to booking ${bookingId}`);
    loadAdminBookings();
}

//   driver status
//=========================
function toggleOnline(){
  let currentUser = JSON.parse(localStorage.getItem("kasibukkie_current_user"));
  currentUser.online = true;
  localStorage.setItem("kasibukkie_current_user", JSON.stringify(currentUser));
  alert("You are now Online!");
}

function toggleOffline(){
  let currentUser = JSON.parse(localStorage.getItem("kasibukkie_current_user"));
  currentUser.online = false;
  localStorage.setItem("kasibukkie_current_user", JSON.stringify(currentUser));
  alert("You are now Offline!");
}

/// Trip request pop-up
//=========================/
function showTripPopup(booking){
  document.getElementById("popup-pickup").innerText = booking.pickup;
  document.getElementById("popup-dropoff").innerText = booking.dropoff;
  document.getElementById("popup-passenger").innerText = booking.customer;
  document.getElementById("popup-payment").innerText = booking.payment;
  document.getElementById("trip-popup").style.display = "block";
}

function acceptTrip(bookingId){
  let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
  const booking = bookings.find(b => b.bookingId === bookingId);
  if(!booking) return;
  booking.status = "Accepted";
  localStorage.setItem("kasibukkie_bookings", JSON.stringify(bookings));
  document.getElementById("trip-popup").style.display = "none";
  loadDriverJobs();
}

function rejectTrip(bookingId){
  let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
  const booking = bookings.find(b => b.bookingId === bookingId);
  if(!booking) return;
  booking.status = "Rejected";
  localStorage.setItem("kasibukkie_bookings", JSON.stringify(bookings));
  document.getElementById("trip-popup").style.display = "none";
  loadDriverJobs();
}
function setDriverLocation(){
  if(navigator.geolocation){
    navigator.geolocation.getCurrentPosition(pos => {
      let currentUser = JSON.parse(localStorage.getItem("kasibukkie_current_user"));
      currentUser.location = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude
      };
      localStorage.setItem("kasibukkie_current_user", JSON.stringify(currentUser));

      // Update in users list too
      let users = JSON.parse(localStorage.getItem("kasibukkie_users")) || [];
      const driver = users.find(u => u.email === currentUser.email);
      if(driver){
        driver.location = currentUser.location;
        localStorage.setItem("kasibukkie_users", JSON.stringify(users));
      }
    });
  } else {
    alert("Geolocation not supported.");
  }
}
function toggleOnline(){
  if(!checkDocumentsBeforeOnline()) return;

  let currentUser = JSON.parse(localStorage.getItem("kasibukkie_current_user"));
  currentUser.online = true;
  localStorage.setItem("kasibukkie_current_user", JSON.stringify(currentUser));

  setDriverLocation(); // capture location when going online
  alert("You are now Online!");
}
drivers.forEach(d => {
  d.distance = calculateDistance(clientLoc, d.location);
});

//Start stop ride
//==================
function updateJobStatus(bookingId, newStatus){
  let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
  const booking = bookings.find(b => b.bookingId === bookingId);
  if(!booking) return;

  booking.status = newStatus;
  localStorage.setItem("kasibukkie_bookings", JSON.stringify(bookings));

  if(newStatus === "Delivered"){
    completeTrip(100); // Example fare, later calculate dynamically
  }

  loadDriverJobs();
}

//wallet and earnings
//==========================
function completeTrip(fare){
  let currentUser = JSON.parse(localStorage.getItem("kasibukkie_current_user"));
  currentUser.earnings = (currentUser.earnings || 0) + fare;
  currentUser.completedTrips = (currentUser.completedTrips || 0) + 1;
  localStorage.setItem("kasibukkie_current_user", JSON.stringify(currentUser));

  document.getElementById("total-earnings").innerText = currentUser.earnings;
  document.getElementById("completed-jobs").innerText = currentUser.completedTrips;
}

//ratings
//====================
function updateDriverRating(driverEmail, rating){
  let users = JSON.parse(localStorage.getItem("kasibukkie_users")) || [];
  const driver = users.find(u => u.email === driverEmail);
  if(!driver) return;

  driver.ratings = driver.ratings || [];
  driver.ratings.push(rating);

  driver.avgRating = driver.ratings.reduce((a,b) => a+b, 0) / driver.ratings.length;
  localStorage.setItem("kasibukkie_users", JSON.stringify(users));

  document.getElementById("driver-rating").innerText = driver.avgRating.toFixed(1);
}

//heatmap
//===================
function loadHeatMap(){
  document.getElementById("heatmap").innerHTML = "<p>🔥 High demand in City Center</p>";
}

//settings CHECK//
//================================
function checkDocumentsBeforeOnline(){
  const docs = JSON.parse(localStorage.getItem("driver_documents")) || {};
  const today = new Date().toISOString().split("T")[0];
  for(let key in docs){
    if(docs[key] && docs[key] < today){
      alert("Your " + key + " has expired. Update documents to go online.");
      return false;
    }
  }
  return true;
}

function toggleOnline(){
  let currentUser = JSON.parse(localStorage.getItem("kasibukkie_current_user"));
  currentUser.online = true;
  localStorage.setItem("kasibukkie_current_user", JSON.stringify(currentUser));
  setDriverLocation(); // must run here
  alert("You are now Online!");
}

//clients rating//
//=======================
function showRatingPopup(driverName){
  document.getElementById("rating-driver-name").innerText = driverName;
  document.getElementById("rating-popup").style.display = "block";
}
document.addEventListener("DOMContentLoaded", () => {
  const stars = document.querySelectorAll(".star");
  stars.forEach(star => {
    star.addEventListener("click", () => {
      const value = star.getAttribute("data-value");
      document.getElementById("rating-score").value = value;

      stars.forEach(s => s.classList.remove("selected"));
      for(let i=0; i<value; i++){
        stars[i].classList.add("selected");
      }
    });
  });
});
function submitRating(){
  const driverName = document.getElementById("rating-driver-name").innerText;
  const score = parseInt(document.getElementById("rating-score").value);
  const feedback = document.getElementById("rating-feedback").value;

  if(!score){
    alert("Please select a rating.");
    return;
  }

  let users = JSON.parse(localStorage.getItem("kasibukkie_users")) || [];
  const driver = users.find(u => u.fullname === driverName && u.role === "driver");
  if(!driver) return;

  driver.ratings = driver.ratings || [];
  driver.feedback = driver.feedback || [];

  driver.ratings.push(score);
  if(feedback) driver.feedback.push(feedback);

  driver.avgRating = driver.ratings.reduce((a,b) => a+b, 0) / driver.ratings.length;

  localStorage.setItem("kasibukkie_users", JSON.stringify(users));

  alert(`You rated ${driverName} ${score} stars.`);
  document.getElementById("rating-popup").style.display = "none";
  document.getElementById("rating-feedback").value = "";
}
if(booking.status === "Delivered"){
  showRatingPopup(booking.driver);
}

//live map//=========
//===========================
function updateDriverLocation(){
  if(navigator.geolocation){
    navigator.geolocation.watchPosition(pos => {
      const location = { lat: pos.coords.latitude, lng: pos.coords.longitude };

      // Send to backend
      fetch("/api/drivers/location", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driverId: currentUser._id, location })
      });
    });
  }
}
// Using WebSocket
socket.on("driverLocationUpdate", data => {
  // Update driver marker on client map
  driverMarker.setPosition(new google.maps.LatLng(data.lat, data.lng));
});
const directionsService = new google.maps.DirectionsService();
const directionsRenderer = new google.maps.DirectionsRenderer();
directionsRenderer.setMap(map);

directionsService.route({
  origin: pickupLocation,
  destination: dropoffLocation,
  travelMode: 'DRIVING'
}, (result, status) => {
  if(status === 'OK'){
    directionsRenderer.setDirections(result);
  }
});
function navigateToTrip(bookingId){
  let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
  const booking = bookings.find(b => b.bookingId === bookingId);
  if(!booking) return;

  // Get driver’s current location
  if(navigator.geolocation){
    navigator.geolocation.getCurrentPosition(pos => {
      const driverLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const pickupLoc = booking.pickupLocation; // must be stored as {lat,lng}
      const dropoffLoc = booking.dropoffLocation; // must be stored as {lat,lng}

      // Initialize map
      const map = new google.maps.Map(document.getElementById("driver-map"), {
        zoom: 14,
        center: driverLoc
      });

      const directionsService = new google.maps.DirectionsService();
      const directionsRenderer = new google.maps.DirectionsRenderer();
      directionsRenderer.setMap(map);

      // Route: driver → pickup → dropoff
      directionsService.route({
        origin: driverLoc,
        waypoints: [{ location: pickupLoc }],
        destination: dropoffLoc,
        travelMode: 'DRIVING'
      }, (result, status) => {
        if(status === 'OK'){
          directionsRenderer.setDirections(result);
        } else {
          alert("Could not load route: " + status);
        }
      });
    });
  }
}
let booking = {
  bookingId: Date.now().toString(),
  customer: currentUser.fullname,
  pickup: "Benoni Mall",
  pickupLocation: { lat: -26.188, lng: 28.320 },
  dropoff: "OR Tambo Airport",
  dropoffLocation: { lat: -26.136, lng: 28.241 },
  vehicle: "Sedan",
  payment: "Cash",
  status: "Pending",
  driver: "Not Assigned"
};
socket.on("driverLocationUpdate", data => {
  driverMarker.setPosition(new google.maps.LatLng(data.lat, data.lng));
});

function navigateToTrip(bookingId){
  let bookings = JSON.parse(localStorage.getItem("kasibukkie_bookings")) || [];
  const booking = bookings.find(b => b.bookingId === bookingId);
  if(!booking) return;

  if(navigator.geolocation){
    navigator.geolocation.getCurrentPosition(pos => {
      const driverLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const pickupLoc = booking.pickupLocation;   // must be stored as {lat,lng}
      const dropoffLoc = booking.dropoffLocation; // must be stored as {lat,lng}

      const map = new google.maps.Map(document.getElementById("driver-map"), {
        zoom: 14,
        center: driverLoc
      });

      const directionsService = new google.maps.DirectionsService();
      const directionsRenderer = new google.maps.DirectionsRenderer();
      directionsRenderer.setMap(map);

      directionsService.route({
        origin: driverLoc,
        waypoints: [{ location: pickupLoc }],
        destination: dropoffLoc,
        travelMode: 'DRIVING'
      }, (result, status) => {
        if(status === 'OK'){
          directionsRenderer.setDirections(result);
        } else {
          alert("Could not load route: " + status);
        }
      });
    });
  }
}

//mobile friendly//
//=========================
function toggleMenu(){
  document.getElementById("menu").classList.toggle("show");
}

//client settings
function openChat(){
  document.getElementById("chatWindow").classList.toggle("hidden");
}

function sendChat(){
  const msg = document.getElementById("chatInput").value;
  if(msg.trim() === "") return;

  const chatBox = document.getElementById("chatMessages");
  const newMsg = document.createElement("p");
  newMsg.textContent = "You: " + msg;
  chatBox.appendChild(newMsg);

  // Simulate support reply
  setTimeout(() => {
    const reply = document.createElement("p");
    reply.textContent = "Support: We received your message.";
    chatBox.appendChild(reply);
  }, 1000);

  document.getElementById("chatInput").value = "";
}

function openReport(){
  document.getElementById("reportWindow").classList.toggle("hidden");
}

function submitReport(){
  const issue = document.getElementById("reportText").value;
  if(issue.trim() === "") return alert("Please describe your issue.");

  fetch("https://your-api.com/report", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ issue })
  })
  .then(res => res.json())
  .then(data => {
    alert("Report submitted successfully!");
    document.getElementById("reportText").value = "";
  })
  .catch(err => console.error(err));
}
