// js/admin.js
let map;
let heatmap;
let allIssues = []; // Store all issues for client-side filtering
let issuesUnsub = null;

import { auth, db } from "./firebase.js";

import { signOut } from
"https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

import {
  collection,
  query,
  doc,
  updateDoc,
  serverTimestamp,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

import { onAuthStateChanged } 
from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

// ---------------------------
// ADMIN AUTH CHECK
// ---------------------------
onAuthStateChanged(auth, async (user) => {
  if (!user) return;

  ensureMapReady();
  subscribeToIssues();
});

// Ensure DOM and Maps are ready before init
function ensureMapReady() {
  function tryInitMap() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", tryInitMap, { once: true });
      return;
    }
    if (typeof google !== "undefined" && google.maps && !map) {
      initAdminMap();
    } else if (!map) {
      setTimeout(tryInitMap, 120);
    }
  }
  tryInitMap();
}

// ---------------------------
// CAMPUS GEOGRAPHIC DATA
// ---------------------------
const CAMPUS_BOUNDS = {
  north: 30.531583,
  south: 30.530269,
  east: 76.674194,
  west: 76.669636
};

const CAMPUS_CENTER = {
  lat: 30.530926,
  lng: 76.671915
};

// ---------------------------
// INITIALIZE ADMIN MAP (Campus-Bound)
// ---------------------------
function initAdminMap() {
  const mapElement = document.getElementById("adminMap");
  if (!mapElement || map) return; // Already initialized

  // Define campus bounds rectangle
  const campusBounds = new google.maps.LatLngBounds(
    new google.maps.LatLng(CAMPUS_BOUNDS.south, CAMPUS_BOUNDS.west),
    new google.maps.LatLng(CAMPUS_BOUNDS.north, CAMPUS_BOUNDS.east)
  );

  // Initialize map centered on campus
  map = new google.maps.Map(mapElement, {
    center: CAMPUS_CENTER,
    zoom: 18, // Appropriate zoom for small campus
    mapTypeId: "roadmap",
    // Restrict panning to campus bounds
    restriction: {
      latLngBounds: campusBounds,
      strictBounds: true
    },
    // Disable UI controls except zoom
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    rotateControl: false,
    scaleControl: false,
    // Keep zoom control enabled
    zoomControl: true,
    zoomControlOptions: {
      position: google.maps.ControlPosition.RIGHT_CENTER
    }
  });

  // Initialize heatmap layer
  heatmap = new google.maps.visualization.HeatmapLayer({
    data: [],
    map: map,
    radius: 55, // Increased for better visibility (demo-safe)
    opacity: 0.8,
    gradient: [
      "rgba(0, 255, 0, 0)",
      "rgba(0, 255, 0, 0.6)",
      "rgba(173, 255, 47, 0.7)",
      "rgba(255, 255, 0, 0.8)",
      "rgba(255, 165, 0, 0.9)",
      "rgba(255, 69, 0, 0.95)",
      "rgba(255, 0, 0, 1)"
    ]
  });
}

// ---------------------------
// SUBSCRIBE TO ALL ISSUES (ADMIN)
// ---------------------------
function subscribeToIssues() {
  if (issuesUnsub) return;

  const tableBody = document.getElementById("issuesTableBody");
  if (!tableBody) return;

  tableBody.innerHTML = "<tr><td colspan='6'>Loading issues...</td></tr>";

  const q = query(collection(db, "issues"));
  issuesUnsub = onSnapshot(q, (snapshot) => {
    if (!snapshot || snapshot.empty) {
      tableBody.innerHTML = "<tr><td colspan='6'>No issues found</td></tr>";
      allIssues = [];
      applyHeatmapFilters();
      updateDashboardCounts();
      console.warn("Add more issues to visualize heatmap intensity");
      return;
    }

    allIssues = [];
    snapshot.forEach((docSnap) => {
      allIssues.push({ id: docSnap.id, ...docSnap.data() });
    });

    tableBody.innerHTML = "";
    allIssues.forEach((issue) => {
      const row = createIssueRow(issue.id, issue);
      tableBody.appendChild(row);
    });

    updateDashboardCounts();
    applyHeatmapFilters();
  }, (err) => {
    console.error("Error loading issues:", err.message);
    tableBody.innerHTML = "<tr><td colspan='6'>Error loading issues</td></tr>";
    allIssues = [];
  });
}

// ---------------------------
// UPDATE DASHBOARD COUNTS
// ---------------------------
function updateDashboardCounts() {
  // Find the value elements within each dashboard card
  const cards = document.querySelectorAll('.dashboard-card');
  
  const total = allIssues.length;
  const openCount = allIssues.filter(i => i.status === "open").length;
  const resolvedCount = allIssues.filter(i => i.status === "resolved").length;

  cards.forEach(card => {
    const label = card.querySelector('.label');
    const value = card.querySelector('.value');
    
    if (label && value) {
      const labelText = label.textContent.trim();
      
      if (labelText === 'Total Issues') {
        value.textContent = total;
      } else if (labelText === 'Open Issues') {
        value.textContent = openCount;
      } else if (labelText === 'Resolved Issues') {
        value.textContent = resolvedCount;
      }
    }
  });
}

// ---------------------------
// CREATE TABLE ROW
// ---------------------------
function createIssueRow(issueId, issue) {
  const tr = document.createElement("tr");

  tr.innerHTML = `
    <td>${issue.title}</td>
    <td>${issue.category}</td>
    <td>${issue.location}</td>
    <td>${issue.createdByEmail}</td>
    <td>
      <select data-id="${issueId}" class="status-select">
        <option value="open" ${issue.status === "open" ? "selected" : ""}>Open</option>
        <option value="in_progress" ${issue.status === "in_progress" ? "selected" : ""}>In Progress</option>
        <option value="resolved" ${issue.status === "resolved" ? "selected" : ""}>Resolved</option>
      </select>
    </td>
    <td>
      <button data-id="${issueId}" class="update-btn">Update</button>
    </td>
  `;

  tr.querySelector(".update-btn").addEventListener("click", handleStatusUpdate);
  return tr;
}

// ---------------------------
// UPDATE ISSUE STATUS (ADMIN)
// ---------------------------
async function handleStatusUpdate(e) {
  const issueId = e.target.dataset.id;
  const select = document.querySelector(`select[data-id="${issueId}"]`);
  const newStatus = select.value;

  try {
    await updateDoc(doc(db, "issues", issueId), {
      status: newStatus,
      updatedAt: serverTimestamp()
    });

    console.log("Issue updated:", issueId);

    // Update local data and refresh heatmap
    const issue = allIssues.find(i => i.id === issueId);
    if (issue) {
      issue.status = newStatus;
      applyHeatmapFilters();
    }

  } catch (err) {
    console.error("Error updating issue:", err.message);
  }
}

// ---------------------------
// APPLY HEATMAP FILTERS
// ---------------------------
function applyHeatmapFilters() {
  const categoryFilter = document.getElementById("categoryFilter");
  const statusFilter = document.getElementById("statusFilter");
  const heatmapToggle = document.getElementById("heatmapToggle");

  if (!categoryFilter || !statusFilter || !heatmapToggle) {
    return;
  }

  const selectedCategory = categoryFilter.value;
  const selectedStatus = statusFilter.value;
  const heatmapEnabled = heatmapToggle.checked;

  // Filter issues based on selected filters
  const filteredIssues = allIssues.filter(issue => {
    const categoryMatch = !selectedCategory || issue.category === selectedCategory;
    const statusMatch = !selectedStatus || issue.status === selectedStatus;
    return categoryMatch && statusMatch;
  });

  // Extract GeoPoints from filtered issues
  // Use ONLY geo field (Firestore GeoPoint) for spatial plotting
  const geoPoints = filteredIssues
    .filter(issue => issue.geo) // Only issues with geo field (GeoPoint)
    .map(issue => {
      const gp = issue.geo;
      // Handle Firestore GeoPoint objects
      if (gp && typeof gp.latitude === 'number' && typeof gp.longitude === 'number') {
        const lat = gp.latitude;
        const lng = gp.longitude;
        
        // Validate that point is within campus bounds (safety check)
        if (lat >= CAMPUS_BOUNDS.south && lat <= CAMPUS_BOUNDS.north &&
            lng >= CAMPUS_BOUNDS.west && lng <= CAMPUS_BOUNDS.east) {
          return new google.maps.LatLng(lat, lng);
        }
      }
      return null;
    })
    .filter(point => point !== null);

  // Update heatmap with filtered data
  updateHeatmap(geoPoints);
  toggleHeatmap(heatmapEnabled);

  if (filteredIssues.length < 5) {
    console.warn("Add more issues to visualize heatmap intensity");
  }
}

// ---------------------------
// UPDATE HEATMAP
// ---------------------------
function updateHeatmap(points) {
  if (!heatmap) return;

  // Use setData to update heatmap without re-initializing
  heatmap.setData(points);
}

// ---------------------------
// TOGGLE HEATMAP VISIBILITY
// ---------------------------
function toggleHeatmap(enabled) {
  if (!heatmap) return;

  if (enabled) {
    heatmap.setMap(map);
    // Show legend when heatmap is enabled
    const legend = document.getElementById("heatmapLegend");
    if (legend) {
      legend.style.display = "block";
    }
  } else {
    heatmap.setMap(null);
    // Hide legend when heatmap is disabled
    const legend = document.getElementById("heatmapLegend");
    if (legend) {
      legend.style.display = "none";
    }
  }
}

// ---------------------------
// DOM EVENT LISTENERS
// ---------------------------
document.addEventListener("DOMContentLoaded", () => {
  const logoutBtn = document.querySelector(".logout-btn");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      try {
        await signOut(auth);
        window.location.href = "login.html";
      } catch (err) {
        console.error("Logout failed:", err.message);
      }
    });
  }

  // Filter event listeners
  const categoryFilter = document.getElementById("categoryFilter");
  const statusFilter = document.getElementById("statusFilter");
  const heatmapToggle = document.getElementById("heatmapToggle");

  if (categoryFilter) {
    categoryFilter.addEventListener("change", applyHeatmapFilters);
  }

  if (statusFilter) {
    statusFilter.addEventListener("change", applyHeatmapFilters);
  }

  if (heatmapToggle) {
    heatmapToggle.addEventListener("change", () => {
      applyHeatmapFilters();
    });
  }
});
