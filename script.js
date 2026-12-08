let map;

/*
 * Coordinates were collected by temporarily adding a click listener to the map
 * that logs event.latLng.lat() and event.latLng.lng() to the console, then
 * clicking each building's bottom-left (south-west) and top-right (north-east)
 * corners. Each box is drawn slightly larger than the building's outline.
 */
const locations = {
    'Cypress Hall': { lat: null , lng: null },
    'Jacaranda Hall': { lat: 34.2411202364986, lng: -118.52892994880676 },
    'University Library': { lat: null, lng: null },
    'Student Recreation Center': { lat: null, lng: null },
    'The Soraya': { lat: null, lng: null }
};

let locationNum = 2;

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
    }); 

    map.addListener('click', (event) => {
        console.log(`Clicked at: ${event.latLng.lat()}, ${event.latLng.lng()}`);
    });

}

function showBuildingName(){
    if (locationNum < 3){
        document.getElementById('JD').style.display = 'block';
    }else if(locationNum < 4){
        document.getElementById('Lib').style.display = 'block';
    }else if(locationNum < 5){
        document.getElementById('SRC').style.display = 'block';
    }else if (locationNum < 6){
        document.getElementById('VPAC').style.display = 'block';
    }

    locationNum++;

}

function selectBuilding(){};

//let button 
const button = document.getElementById('btn');
button.addEventListener('click', showBuildingName);