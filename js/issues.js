import { onAuthStateChanged } 
from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

import { auth, db } from './firebase.js';
import { 
    GeoPoint,
    addDoc, 
    collection, 
    query, 
    where, 
    getDocs, 
    serverTimestamp 
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

// TASK 1 — LOCATION STATE MANAGEMENT
// Single shared location state
let selectedLocation = {
    geo: null, // Firestore GeoPoint
    source: null // "gps" | "map" | "manual"
};

// Google Map instance and marker (for form preview)
let studentMap = null;
let studentMapMarker = null;

// Student heatmap map and layer
let studentHeatmapMap = null;
let studentHeatmap = null;
let studentSelectionMarker = null;

// Campus geographic data (same as admin)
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

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
    initializeIssueForm();
    initStudentMap();
    initStudentHeatmapMap();
  
    onAuthStateChanged(auth, (user) => {
      if (user) {
        loadMyIssues();
      }
    });
});

/**
 * Initialize the issue report form submission handler
 */
function initializeIssueForm() {
    const issueForm = document.getElementById('issueForm');
    
    if (!issueForm) {
        console.error('Issue form not found');
        return;
    }

    issueForm.addEventListener('submit', handleFormSubmit);

    // TASK 2 — USE CURRENT LOCATION (GPS)
    const locationBtn = document.querySelector('.location-btn');
    if (locationBtn) {
        locationBtn.addEventListener('click', handleUseCurrentLocation);
    }

    // TASK 4 — MANUAL LOCATION INPUT
    const locationInput = document.getElementById('issueLocation');
    if (locationInput) {
        // Create confirm button for manual location
        const confirmBtn = document.createElement('button');
        confirmBtn.type = 'button';
        confirmBtn.className = 'location-btn';
        confirmBtn.textContent = 'Confirm Location';
        confirmBtn.style.display = 'none';
        confirmBtn.addEventListener('click', handleConfirmManualLocation);
        
        // Insert confirm button after location input
        locationInput.parentNode.appendChild(confirmBtn);
        
        // Show/hide confirm button based on input
        locationInput.addEventListener('input', () => {
            const hasText = locationInput.value.trim().length > 0;
            confirmBtn.style.display = hasText ? 'inline-block' : 'none';
            
            // Clear location state when input changes
            if (selectedLocation.source === 'manual') {
                clearLocationState();
            }
        });
    }
}

// TASK 2 — USE CURRENT LOCATION (GPS)
/**
 * Handle "Use Current Location" button click
 */
function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
        showLocationMessage('GPS not supported. Please use map or manual entry.', 'error');
        return;
    }

    showLocationMessage('Getting your location...', 'info');

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            
            // Validate coordinates are within campus bounds
            if (lat >= CAMPUS_BOUNDS.south && lat <= CAMPUS_BOUNDS.north &&
                lng >= CAMPUS_BOUNDS.west && lng <= CAMPUS_BOUNDS.east) {
                
                // Update location state
                selectedLocation.geo = new GeoPoint(lat, lng);
                selectedLocation.source = 'gps';
                
                // Place marker on map
                updateMapWithLocation(lat, lng);
                
                showLocationMessage('Location detected successfully!', 'success');
            } else {
                showLocationMessage('You appear to be outside campus. Please use map or manual entry.', 'error');
            }
        },
        (error) => {
            console.error('Geolocation error:', error);
            showLocationMessage('Location access blocked. Use map or manual entry.', 'error');
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
        }
    );
}

// TASK 4 — MANUAL LOCATION INPUT
/**
 * Handle manual location confirmation
 */
async function handleConfirmManualLocation() {
    const locationInput = document.getElementById('issueLocation');
    const locationText = locationInput.value.trim();
    
    if (!locationText) {
        showLocationMessage('Please enter a location description.', 'error');
        return;
    }

    showLocationMessage('Resolving location...', 'info');

    try {
        const geoPoint = await geocodeLocationWithBias(locationText);
        
        if (geoPoint) {
            // Update location state
            selectedLocation.geo = geoPoint;
            selectedLocation.source = 'manual';
            
            // Place marker on map
            updateMapWithLocation(geoPoint.latitude, geoPoint.longitude);
            
            showLocationMessage('Location confirmed successfully!', 'success');
        } else {
            showLocationMessage('Could not resolve location. Please click on the map.', 'error');
        }
    } catch (error) {
        console.error('Geocoding error:', error);
        showLocationMessage('Could not resolve location. Please click on the map.', 'error');
    }
}

/**
 * Geocode location text to GeoPoint with campus bias
 */
async function geocodeLocationWithBias(address) {
    if (!address || !address.trim()) {
        return null;
    }

    // Bias results to campus area
    const bounds = `${CAMPUS_BOUNDS.south},${CAMPUS_BOUNDS.west}|${CAMPUS_BOUNDS.north},${CAMPUS_BOUNDS.east}`;
    
    const url =
      "https://maps.googleapis.com/maps/api/geocode/json" +
      `?address=${encodeURIComponent(address.trim())}` +
      `&bounds=${bounds}` +
      `&key=AIzaSyBm-omynCqhM2uMj4nd7JDxkegyUdSm1to`;
  
    try {
        const res = await fetch(url);
        const data = await res.json();
    
        if (data.status !== "OK" || !data.results.length) {
            console.warn("Geocoding failed:", data.status);
            return null;
        }

        const loc = data.results[0].geometry.location;
        
        // Validate result is within campus bounds
        if (loc.lat >= CAMPUS_BOUNDS.south && loc.lat <= CAMPUS_BOUNDS.north &&
            loc.lng >= CAMPUS_BOUNDS.west && loc.lng <= CAMPUS_BOUNDS.east) {
            return new GeoPoint(loc.lat, loc.lng);
        } else {
            console.warn("Geocoded location outside campus bounds");
            return null;
        }
    } catch (error) {
        console.error("Geocoding error:", error);
        return null;
    }
}

/**
 * Clear location state
 */
function clearLocationState() {
    selectedLocation.geo = null;
    selectedLocation.source = null;
    
    // Remove markers
    if (studentMapMarker) {
        studentMapMarker.setMap(null);
        studentMapMarker = null;
    }
    if (studentSelectionMarker) {
        studentSelectionMarker.setMap(null);
        studentSelectionMarker = null;
    }
    
    // Hide map preview
    const mapPreviewContainer = document.getElementById('mapPreviewContainer');
    if (mapPreviewContainer) {
        mapPreviewContainer.style.display = 'none';
    }
    
    hideLocationMessage();
}

/**
 * Update map with location and place marker
 */
function updateMapWithLocation(lat, lng) {
    const position = { lat, lng };
    
    // Update preview map
    if (studentMap) {
        studentMap.setCenter(position);
        studentMap.setZoom(18);
        
        if (studentMapMarker) {
            studentMapMarker.setMap(null);
        }
        
        studentMapMarker = new google.maps.Marker({
            position: position,
            map: studentMap,
            draggable: false,
            animation: google.maps.Animation.DROP
        });
        
        // Show map preview
        const mapPreviewContainer = document.getElementById('mapPreviewContainer');
        if (mapPreviewContainer) {
            mapPreviewContainer.style.display = 'block';
        }
    }
    
    // Update main map marker
    if (studentHeatmapMap) {
        if (studentSelectionMarker) {
            studentSelectionMarker.setMap(null);
        }
        
        studentSelectionMarker = new google.maps.Marker({
            position: position,
            map: studentHeatmapMap,
            draggable: false,
            animation: google.maps.Animation.DROP
        });
    }
}

/**
 * Show location message
 */
function showLocationMessage(message, type = 'info') {
    const warningElement = document.getElementById('locationWarning');
    if (warningElement) {
        warningElement.textContent = message;
        warningElement.className = `location-warning ${type}`;
        warningElement.style.display = 'block';
    }
}

/**
 * Hide location message
 */
function hideLocationMessage() {
    const warningElement = document.getElementById('locationWarning');
    if (warningElement) {
        warningElement.style.display = 'none';
    }
}
function initStudentMap() {
    const mapPreview = document.getElementById('mapPreview');
    
    if (!mapPreview) {
        console.error('Map preview container not found');
        return;
    }

    // Wait for Google Maps API to load
    if (typeof google === 'undefined' || !google.maps) {
        // Retry after a short delay if Google Maps API hasn't loaded yet
        setTimeout(initStudentMap, 100);
        return;
    }

    // Initialize map with default center (will be updated when location is resolved)
    studentMap = new google.maps.Map(mapPreview, {
        zoom: 15,
        center: { lat: 0, lng: 0 },
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true
    });
}

/**
 * Handle form submission - create new issue in Firestore
 */
async function handleFormSubmit(event) {
    event.preventDefault();

    // Check if user is logged in
    if (!auth.currentUser) {
        showLocationMessage('User must be logged in to report an issue', 'error');
        return;
    }

    // Get form inputs
    const titleInput = document.getElementById('issueTitle');
    const descriptionInput = document.getElementById('issueDescription');
    const categoryInput = document.getElementById('issueCategory');
    const locationInput = document.getElementById('issueLocation');

    if (!titleInput || !descriptionInput || !categoryInput || !locationInput) {
        showLocationMessage('One or more form fields not found', 'error');
        return;
    }

    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();
    const category = categoryInput.value;
    const location = locationInput.value.trim();

    // Validate required fields
    if (!title || !description || !category || !location) {
        showLocationMessage('All fields are required', 'error');
        return;
    }

    // TASK 5 — ISSUE SUBMISSION VALIDATION (MODIFIED)
    console.log('Submission validation - selectedLocation:', selectedLocation);
    
    // Allow submission if either:
    // 1. Location has been confirmed via GPS/map/geocoding (selectedLocation.geo exists)
    // 2. User has typed a location description (location text exists)
    if (!selectedLocation.geo && !location) {
        showLocationMessage('Please select a location on the map, use GPS, or type a location description', 'error');
        return;
    }

    console.log('Location validation passed, proceeding with submission...');

    try {
        // Create issue document in Firestore
        console.log('Creating issue with geo:', selectedLocation.geo);
        
        const issueData = {
            title: title,
            description: description,
            category: category,
            location: location,
            locationDescription: location, // Store manual text
            locationSource: selectedLocation.source || 'text', // Store source or 'text' if no geo
            status: "open",
            createdBy: auth.currentUser.uid,
            createdByEmail: auth.currentUser.email,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };

        // Only add geo field if we have coordinates
        if (selectedLocation.geo) {
            issueData.geo = selectedLocation.geo;
        }
           
        await addDoc(collection(db, 'issues'), issueData);
        
        showLocationMessage('Issue reported successfully!', 'success');
        
        // Reset form and state
        event.target.reset();
        clearLocationState();
        
        // Reload user's issues list
        loadMyIssues();
        
        // Hide success message after 3 seconds
        setTimeout(() => {
            hideLocationMessage();
        }, 3000);
        
    } catch (error) {
        // Log the actual Firestore error
        console.error('Firestore submission error:', error);
        
        // Display user-friendly message
        showLocationMessage('Location detected, but submission failed. Please try again.', 'error');
    }
}

/**
 * Fetch and display the current user's reported issues
 */
async function loadMyIssues() {
    const issuesListContainer = document.getElementById('issuesList');
    
    if (!issuesListContainer) {
        console.error('Issues list container not found');
        return;
    }

    // Check if user is logged in
    if (!auth.currentUser) {
        issuesListContainer.textContent = 'Please log in to view your issues';
        return;
    }

    try {
        // Query issues created by current user
        const issuesQuery = query(
            collection(db, 'issues'),
            where('createdBy', '==', auth.currentUser.uid)
        );

        const querySnapshot = await getDocs(issuesQuery);

        if (querySnapshot.empty) {
            renderMyIssues([]);
            return;
        }

        // Convert snapshot to array
        const issues = [];
        querySnapshot.forEach((doc) => {
            issues.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // Render issues
        renderMyIssues(issues);

    } catch (error) {
        console.error('Error loading issues:', error);
        renderMyIssues([]);
    }
}

/**
 * Render issues list in the container
 */
function renderMyIssues(issues) {
    const container = document.getElementById('issuesList');
    if (!container) return;

    if (!issues || issues.length === 0) {
        container.innerHTML = '<div class="empty-state">No issues reported yet.</div>';
        const seeAllBtn = document.getElementById('seeAllBtn');
        if (seeAllBtn) {
            seeAllBtn.style.display = 'none';
        }
        updateStudentHeatmap([]);
        return;
    }

    container.innerHTML = '';
    
    // Show "See All" button if more than 5 issues
    const seeAllBtn = document.getElementById('seeAllBtn');
    if (seeAllBtn) {
        seeAllBtn.style.display = issues.length > 5 ? 'block' : 'none';
    }

    // Render issues as cards
    issues.forEach((issue) => {
        const issueCard = createIssueCard(issue);
        container.appendChild(issueCard);
    });

    // Extract GeoPoints and update heatmap
    const geoPoints = issues
        .filter(issue => issue.geo)
        .map(issue => {
            const gp = issue.geo;
            if (gp && typeof gp.latitude === 'number' && typeof gp.longitude === 'number') {
                const lat = gp.latitude;
                const lng = gp.longitude;
                // Validate within campus bounds
                if (lat >= CAMPUS_BOUNDS.south && lat <= CAMPUS_BOUNDS.north &&
                    lng >= CAMPUS_BOUNDS.west && lng <= CAMPUS_BOUNDS.east) {
                    return new google.maps.LatLng(lat, lng);
                }
            }
            return null;
        })
        .filter(point => point !== null);

    updateStudentHeatmap(geoPoints);
}

/**
 * Create a DOM element for a single issue card
 */
function createIssueCard(issue) {
    const card = document.createElement('div');
    card.className = 'issue-card';
    
    // Left section: Title and details
    const leftSection = document.createElement('div');
    leftSection.className = 'issue-card-left';
    
    const titleElement = document.createElement('h3');
    titleElement.className = 'issue-card-title';
    titleElement.textContent = issue.title || 'Untitled Issue';
    
    const detailsDiv = document.createElement('div');
    detailsDiv.className = 'issue-card-details';
    
    const categoryElement = document.createElement('span');
    categoryElement.className = 'issue-card-category';
    categoryElement.textContent = issue.category || 'N/A';
    
    const locationText = issue.building 
        ? `${issue.building} - ${issue.location || ''}`.trim()
        : (issue.location || 'N/A');
    const locationElement = document.createElement('span');
    locationElement.className = 'issue-card-location';
    locationElement.textContent = locationText;
    
    detailsDiv.appendChild(categoryElement);
    detailsDiv.appendChild(document.createTextNode(' • '));
    detailsDiv.appendChild(locationElement);
    
    leftSection.appendChild(titleElement);
    leftSection.appendChild(detailsDiv);
    
    // Right section: Status badge
    const rightSection = document.createElement('div');
    rightSection.className = 'issue-card-right';
    
    const statusElement = document.createElement('span');
    const statusValue = issue.status || 'open';
    statusElement.className = `issue-status-badge status-${statusValue}`;
    
    // Format status text
    let statusText = statusValue;
    if (statusText === 'in_progress') {
        statusText = 'In Progress';
    } else {
        statusText = statusText.charAt(0).toUpperCase() + statusText.slice(1);
    }
    statusElement.textContent = statusText;
    
    rightSection.appendChild(statusElement);
    
    // Assemble card
    card.appendChild(leftSection);
    card.appendChild(rightSection);
    
    return card;
}

/**
 * Initialize campus-bounded map for student heatmap
 */
function initStudentHeatmapMap() {
    const mapElement = document.getElementById('map');
    if (!mapElement || studentHeatmapMap) return; // Already initialized

    // Wait for Google Maps API to load
    if (typeof google === 'undefined' || !google.maps) {
        setTimeout(initStudentHeatmapMap, 100);
        return;
    }

    // Define campus bounds rectangle
    const campusBounds = new google.maps.LatLngBounds(
        new google.maps.LatLng(CAMPUS_BOUNDS.south, CAMPUS_BOUNDS.west),
        new google.maps.LatLng(CAMPUS_BOUNDS.north, CAMPUS_BOUNDS.east)
    );

    // Initialize map centered on campus
    studentHeatmapMap = new google.maps.Map(mapElement, {
        center: CAMPUS_CENTER,
        zoom: 18,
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
        zoomControl: true,
        zoomControlOptions: {
            position: google.maps.ControlPosition.RIGHT_CENTER
        }
    });

    // Initialize heatmap layer
    studentHeatmap = new google.maps.visualization.HeatmapLayer({
        data: [],
        map: studentHeatmapMap,
        radius: 38, // Slightly smaller than admin (35-40 range)
        gradient: [
            'rgba(0, 255, 255, 0)',
            'rgba(0, 255, 255, 0.6)',
            'rgba(0, 191, 255, 0.7)',
            'rgba(0, 127, 255, 0.8)',
            'rgba(0, 63, 255, 0.9)',
            'rgba(0, 0, 255, 1)'
        ]
    });

    // TASK 3 — MAP CLICK LOCATION (PRIMARY METHOD)
    // Map click handler for pin placement
    studentHeatmapMap.addListener('click', (e) => {
        const position = e.latLng;
        const lat = position.lat();
        const lng = position.lng();
        
        // 1. Remove existing marker (handled in updateMapWithLocation)
        // 2. Place a new marker (handled in updateMapWithLocation)
        // 3. Create a Firestore GeoPoint
        const geoPoint = new GeoPoint(lat, lng);
        
        // 4. Assign it directly - NO temporary variables, NO local shadowing
        selectedLocation.geo = geoPoint;
        selectedLocation.source = 'map';
        
        console.log('Map click - selectedLocation updated:', selectedLocation);
        
        // Update map with location
        updateMapWithLocation(lat, lng);
        
        showLocationMessage('Location selected on map!', 'success');
    });
}

/**
 * Update student heatmap with GeoPoints
 */
function updateStudentHeatmap(points) {
    if (!studentHeatmap) {
        // Retry initialization if map not ready
        if (typeof google !== 'undefined' && google.maps && !studentHeatmapMap) {
            initStudentHeatmapMap();
        }
        return;
    }

    // TASK 6 — HEATMAP COMPATIBILITY (CRITICAL)
    // Use setData to update heatmap without re-initializing
    // Only use geo field, ignore issues where geo is null
    studentHeatmap.setData(points);
}

