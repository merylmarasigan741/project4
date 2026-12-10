let map;

/*
 * Coordinates were collected by temporarily adding a click listener to the map
 * that logs event.latLng.lat() and event.latLng.lng() to the console, then
 * clicking each building's bottom-left (south-west) and top-right (north-east)
 * corners. Each box is drawn slightly larger than the building's outline.
 *
 * Raw corners (bl = bottom-left / south-west, tr = top-right / north-east):
 *   Cypress Hall:       bl: 34.23605867644894, -118.53003197720588   tr: 34.23667956120127, -118.52932923844398
 *   Jacaranda Hall:     bl: 34.241030382170855, -118.52942697321267  tr: 34.241974956371344, -118.52789274965615
 *   University Library: bl: 34.23961793571661, -118.52986467619628   tr: 34.240345226646525, -118.52867377539367
 *   SRC:                bl: 34.239361213544605, -118.52547658224792  tr: 34.24057287615898, -118.5247899367401
 *                       (bl lat re-clicked: the original corner was south of the road below the SRC)
 *   The Soraya:         bl: 34.2358280609462, -118.52872842362464    tr: 34.236604168297006, -118.52755361607612
 *
 * Mapping to bounds: north = tr lat, south = bl lat, east = tr lng, west = bl lng
 */
const locations = {
    'Cypress Hall': { north: 34.23668, south: 34.23606, east: -118.52933, west: -118.53003 },
    'Jacaranda Hall': { north: 34.24197, south: 34.24103, east: -118.52789, west: -118.52943 },
    'University Library': { north: 34.24035, south: 34.23962, east: -118.52867, west: -118.52986 },
    'Student Recreation Center': { north: 34.24057, south: 34.23936, east: -118.52479, west: -118.52548 },
    'The Soraya': { north: 34.23660, south: 34.23583, east: -118.52755, west: -118.52873 }
};

// ids of the location name <p> elements in index.html, in the same order as locations
const locationIds = ['CY', 'JD', 'Lib', 'SRC', 'VPAC'];

let locationNum = 0;

let numCorrect = 0;

// Timer: starts on the first guess (Cypress Hall), stops after the last guess
let startTime = null;     // time of the first guess, in milliseconds
let timerInterval = null; // id returned by setInterval, used to stop the timer

// Every rectangle drawn on the map, so Reset can remove them
let rectangles = [];

/*
 * initMap
 * Called automatically by the Google Maps API once its script finishes loading
 * (set by "callback=initMap" in index.html). Creates the map inside the #map div,
 * centered on the CSUN campus.
 */
function initMap(){
    map = new google.maps.Map(document.getElementById("map"), {
        /*
         * Center is the midpoint of the outermost edges of all 5 quiz locations,
         * so every building fits on screen:
         *   lat = (Jacaranda north 34.24197 + Soraya south 34.23583) / 2 = 34.2389
         *   lng = (SRC east -118.52479 + Cypress west -118.53003) / 2 = -118.5274
         */
        center: {lat: 34.2389, lng: -118.5274},
        zoom: 17,
        gestureHandling: 'none', // don't allow map to be dragged
        disableDoubleClickZoom: true, // don't allow map to be zoomed by double-clicking
        keyboardShortcuts: false, // don't allow map to be zoomed with keyboard
        disableDefaultUI: true, // don't show zoom buttons or map type selector
        // hide all labels (building names, street names, icons) so the quiz isn't trivial
        styles: [
            {
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
            }
        ]
    }); 

    map.addListener('dblclick', (event) => {
        console.log(`Clicked at: ${event.latLng.lat()}, ${event.latLng.lng()}`);

        // Look up the current building's bounds using locationNum as an index
        // into the list of location names (0 = Cypress Hall, 4 = The Soraya)
        const currentName = Object.keys(locations)[locationNum];
        const currentBounds = locations[currentName];

        // Stop once all 5 locations have been answered
        if (locationNum >= Object.keys(locations).length) {
            return;
        }

        // Start the timer on the first guess (Cypress Hall)
        if (locationNum === 0) {
            startTimer();
        }

        // Build a LatLngBounds from the south-west and north-east corners
        // so we can check whether the double-click landed inside the building
        const buildingBounds = new google.maps.LatLngBounds(
            { lat: currentBounds.south, lng: currentBounds.west },
            { lat: currentBounds.north, lng: currentBounds.east }
        );
        const isCorrect = buildingBounds.contains(event.latLng);

        // Green if the user found the building, red if not
        // (Google's own green/red, dark enough to read as text on the white name cards)
        const color = isCorrect ? "#188038" : "#d93025";

        // Draw the correct building's area in the chosen color
        const rectangle = new google.maps.Rectangle({
            strokeColor: color,
            strokeOpacity: 0.8,
            strokeWeight: 2,
            fillColor: color,
            fillOpacity: 0.35,
            map,
            bounds: currentBounds,
            clickable: false, // let later double-clicks pass through to the map
        });
        rectangles.push(rectangle); // remember it so Reset can remove it


        // Color the current location's name to match the result
        document.getElementById(locationIds[locationNum]).style.color = color;

        // Update the score display
        if (isCorrect) {
            numCorrect++;
        }
        document.getElementById("score").textContent = numCorrect;

        // Move on to the next location and show its name
        locationNum++;
        if (locationNum < Object.keys(locations).length) {
            showBuildingName();
        }

        if (locationNum >= Object.keys(locations).length)   {
            // All locations have been answered, so stop the timer and show the results
            stopTimer();
            document.getElementById("score").textContent = numCorrect;
            document.getElementById("results").style.display = 'block';

            
        }
    });

    


}

// Shows the name of the current location (locationNum) in the left panel.
// locationNum is advanced in the dblclick listener after each answer.
function showBuildingName(){
    document.getElementById(locationIds[locationNum]).style.display = 'block';
}

// Pads a number with leading zeros, e.g. pad(7, 2) -> "07", pad(5, 3) -> "005"
function pad(num, length){
    return String(num).padStart(length, '0');
}

// Writes the time since the first guess into the timer as HH:MM:SS plus milliseconds
function updateTimer(){
    const elapsed = Date.now() - startTime; // milliseconds

    const hours = Math.floor(elapsed / 3600000);
    const minutes = Math.floor(elapsed / 60000) % 60;
    const seconds = Math.floor(elapsed / 1000) % 60;
    const milliseconds = elapsed % 1000;

    document.getElementById("timer-main").textContent =
        `${pad(hours, 2)}:${pad(minutes, 2)}:${pad(seconds, 2)}`;
    document.getElementById("timer-ms").textContent = pad(milliseconds, 3);
}

// Records the start time and refreshes the timer display every 10 ms
function startTimer(){
    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 10);
}

// Stops the timer and shows the exact final time
function stopTimer(){
    clearInterval(timerInterval);
    updateTimer();
}

/*
 * resetGame
 * Puts the quiz back to its starting state: removes the rectangles from the map,
 * hides every location name except Cypress Hall, clears the colors and score,
 * and stops the timer and sets it back to 00:00:00 000.
 */
function resetGame(){
    // Remove every rectangle from the map
    rectangles.forEach((rectangle) => rectangle.setMap(null));
    rectangles = [];

    // Clear the inline styles we set during the game, so the CSS takes over again:
    // Cypress Hall is visible, the other names are hidden by the .location class
    locationIds.forEach((id) => {
        const nameElement = document.getElementById(id);
        nameElement.style.color = '';
        nameElement.style.display = '';
    });

    // Reset the score and hide the results
    locationNum = 0;
    numCorrect = 0;
    document.getElementById("score").textContent = '';
    document.getElementById("results").style.display = '';

    // Stop the timer and set the display back to zero
    clearInterval(timerInterval);
    timerInterval = null;
    startTime = null;
    document.getElementById("timer-main").textContent = '00:00:00';
    document.getElementById("timer-ms").textContent = '000';
}

document.getElementById("reset-btn").addEventListener('click', resetGame);
