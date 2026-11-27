
const RESTAURANT_WHATSAPP = "916378115594";
const API_URL = "https://restaurantpro-backend.onrender.com";

let cart = [];
let selectedCustomerLocation = null;
let customerLocationMap = null;
let customerLocationMarker = null;

// Internal tracking storage
const TRACKING_STORAGE_KEY =
    "restaurantpro_current_tracking";

const CUSTOMER_LOCATION_KEY =
    "restaurantpro_customer_location";

// Restaurant location
const RESTAURANT_LOCATION = {
    latitude: 26.809778,
    longitude: 75.818833
};

// Load Leaflet Map
let leafletLoadingPromise = null;

function loadLeaflet() {
    if (window.L) {
        return Promise.resolve();
    }

    if (leafletLoadingPromise) {
        return leafletLoadingPromise;
    }

    leafletLoadingPromise = new Promise(
        function(resolve, reject) {
            const css = document.createElement("link");

            css.rel = "stylesheet";
            css.href =
                "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";

            document.head.appendChild(css);

            const script = document.createElement("script");

            script.src =
                "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

            script.onload = resolve;

            script.onerror = function() {
                reject(
                    new Error("Map load nahi ho paya.")
                );
            };

            document.head.appendChild(script);
        }
    );

    return leafletLoadingPromise;
}

// Create Customer Location UI
function createCustomerLocationUI() {
    const addressInput = document.getElementById(
        "customer-address"
    );

    if (!addressInput) {
        console.warn(
            "customer-address input nahi mila."
        );
        return;
    }

    if (
        document.getElementById(
            "customer-location-section"
        )
    ) {
        return;
    }

    const section = document.createElement("div");

    section.id = "customer-location-section";

    section.style.marginTop = "15px";
    section.style.marginBottom = "15px";

    const locationButton = document.createElement("button");

    locationButton.type = "button";
    locationButton.textContent =
        "📍 Choose Delivery Location";

    locationButton.style.width = "100%";
    locationButton.style.padding = "13px";
    locationButton.style.background = "#d9a928";
    locationButton.style.color = "#080808";
    locationButton.style.border = "none";
    locationButton.style.borderRadius = "8px";
    locationButton.style.fontSize = "15px";
    locationButton.style.fontWeight = "bold";
    locationButton.style.cursor = "pointer";

    locationButton.onclick = openCustomerLocationMap;

    const locationStatus = document.createElement("p");

    locationStatus.id = "customer-location-status";

    locationStatus.textContent =
        "Please select your delivery location on the map.";

    locationStatus.style.marginTop = "8px";
    locationStatus.style.fontSize = "13px";
    locationStatus.style.color = "#d9a928";

    section.append(
        locationButton,
        locationStatus
    );

    addressInput.insertAdjacentElement(
        "afterend",
        section
    );

    // Restore previously selected location
    const savedLocation = localStorage.getItem(
        CUSTOMER_LOCATION_KEY
    );

    if (savedLocation) {
        try {
            selectedCustomerLocation =
                JSON.parse(savedLocation);

            updateCustomerLocationStatus();
        } catch (error) {
            localStorage.removeItem(
                CUSTOMER_LOCATION_KEY
            );
        }
    }
}

// Update location status
function updateCustomerLocationStatus() {
    const status = document.getElementById(
        "customer-location-status"
    );

    if (!status) return;

    if (!selectedCustomerLocation) {
        status.textContent =
            "Please select your delivery location on the map.";

        return;
    }

    status.textContent =
        "✅ Delivery location selected: " +
        selectedCustomerLocation.latitude.toFixed(6) +
        ", " +
        selectedCustomerLocation.longitude.toFixed(6);
}

// Create Map Modal
function createCustomerLocationModal() {
    if (
        document.getElementById(
            "customer-location-modal"
        )
    ) {
        return;
    }

    const modal = document.createElement("div");

    modal.id = "customer-location-modal";

    modal.style.position = "fixed";
    modal.style.inset = "0";
    modal.style.background = "rgba(0,0,0,0.85)";
    modal.style.zIndex = "10000";
    modal.style.display = "none";
    modal.style.alignItems = "center";
    modal.style.justifyContent = "center";
    modal.style.padding = "15px";
    modal.style.boxSizing = "border-box";

    const panel = document.createElement("div");

    panel.style.width = "100%";
    panel.style.maxWidth = "700px";
    panel.style.background = "#111";
    panel.style.border = "1px solid #d9a928";
    panel.style.borderRadius = "14px";
    panel.style.padding = "15px";
    panel.style.boxSizing = "border-box";

    const heading = document.createElement("h2");

    heading.textContent =
        "Choose Your Delivery Location";

    heading.style.color = "#d9a928";
    heading.style.marginBottom = "10px";
    heading.style.fontSize = "20px";

    const instructions = document.createElement("p");

    instructions.textContent =
        "Map par apne ghar ya delivery point par click karein.";

    instructions.style.color = "#fff";
    instructions.style.fontSize = "14px";
    instructions.style.marginBottom = "10px";

    const mapContainer = document.createElement("div");

    mapContainer.id = "customer-location-map";

    mapContainer.style.width = "100%";
    mapContainer.style.height = "350px";
    mapContainer.style.borderRadius = "8px";
    mapContainer.style.overflow = "hidden";

    const gpsButton = document.createElement("button");

    gpsButton.type = "button";
    gpsButton.textContent =
        "🎯 Use My Current Location";

    gpsButton.style.width = "100%";
    gpsButton.style.padding = "12px";
    gpsButton.style.marginTop = "12px";
    gpsButton.style.background = "#222";
    gpsButton.style.color = "#d9a928";
    gpsButton.style.border = "1px solid #d9a928";
    gpsButton.style.borderRadius = "8px";
    gpsButton.style.cursor = "pointer";

    gpsButton.onclick = useCurrentCustomerLocation;

    const confirmButton = document.createElement("button");

    confirmButton.type = "button";
    confirmButton.textContent =
        "Confirm Delivery Location";

    confirmButton.style.width = "100%";
    confirmButton.style.padding = "13px";
    confirmButton.style.marginTop = "10px";
    confirmButton.style.background = "#d9a928";
    confirmButton.style.color = "#080808";
    confirmButton.style.border = "none";
    confirmButton.style.borderRadius = "8px";
    confirmButton.style.fontWeight = "bold";
    confirmButton.style.cursor = "pointer";

    confirmButton.onclick =
        confirmCustomerLocation;

    const closeButton = document.createElement("button");

    closeButton.type = "button";
    closeButton.textContent = "Close";

    closeButton.style.width = "100%";
    closeButton.style.padding = "10px";
    closeButton.style.marginTop = "8px";
    closeButton.style.background = "transparent";
    closeButton.style.color = "#fff";
    closeButton.style.border = "1px solid #555";
    closeButton.style.borderRadius = "8px";
    closeButton.style.cursor = "pointer";

    closeButton.onclick = closeCustomerLocationMap;

    panel.append(
        heading,
        instructions,
        mapContainer,
        gpsButton,
        confirmButton,
        closeButton
    );

    modal.appendChild(panel);

    document.body.appendChild(modal);
}

// Open map
async function openCustomerLocationMap() {
    createCustomerLocationModal();

    const modal = document.getElementById(
        "customer-location-modal"
    );

    modal.style.display = "flex";

    try {
        await loadLeaflet();

        const mapElement = document.getElementById(
            "customer-location-map"
        );

        if (!customerLocationMap) {
            let startingLocation = [
                RESTAURANT_LOCATION.latitude,
                RESTAURANT_LOCATION.longitude
            ];

            if (selectedCustomerLocation) {
                startingLocation = [
                    selectedCustomerLocation.latitude,
                    selectedCustomerLocation.longitude
                ];
            }

            customerLocationMap = L.map(
                mapElement
            ).setView(startingLocation, 15);

            L.tileLayer(
                "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
                {
                    attribution:
                        "Tiles © Esri"
                }
            ).addTo(customerLocationMap);

            customerLocationMap.on(
                "click",
                function(event) {
                    setCustomerLocation(
                        event.latlng.lat,
                        event.latlng.lng
                    );
                }
            );
        }

        setTimeout(function() {
            customerLocationMap.invalidateSize();
        }, 200);

        if (selectedCustomerLocation) {
            setCustomerLocation(
                selectedCustomerLocation.latitude,
                selectedCustomerLocation.longitude
            );
        }

    } catch (error) {
        alert(
            "Map load nahi hua. Internet connection check karein."
        );

        console.error(error);
    }
}

// Set customer pin on map
function setCustomerLocation(latitude, longitude) {
    if (!customerLocationMap) return;

    selectedCustomerLocation = {
        latitude: Number(latitude),
        longitude: Number(longitude)
    };

    const position = [
        selectedCustomerLocation.latitude,
        selectedCustomerLocation.longitude
    ];

    if (!customerLocationMarker) {
        customerLocationMarker = L.marker(
            position,
            {
                draggable: true
            }
        ).addTo(customerLocationMap);

        customerLocationMarker.on(
            "dragend",
            function(event) {
                const position =
                    event.target.getLatLng();

                setCustomerLocation(
                    position.lat,
                    position.lng
                );
            }
        );
    } else {
        customerLocationMarker.setLatLng(
            position
        );
    }

    customerLocationMap.setView(
        position,
        16
    );
}

// Use GPS current location
function useCurrentCustomerLocation() {
    if (!navigator.geolocation) {
        alert(
            "Aapke browser mein GPS location support nahi hai."
        );
        return;
    }

    navigator.geolocation.getCurrentPosition(
        function(position) {
            setCustomerLocation(
                position.coords.latitude,
                position.coords.longitude
            );
        },
        function(error) {
            alert(
                "Current location nahi mil payi. Map par click karke location select karein."
            );

            console.error(error);
        },
        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}

// Confirm selected location
function confirmCustomerLocation() {
    if (!selectedCustomerLocation) {
        alert(
            "Pehle map par apni delivery location select karein."
        );
        return;
    }

    localStorage.setItem(
        CUSTOMER_LOCATION_KEY,
        JSON.stringify(
            selectedCustomerLocation
        )
    );

    updateCustomerLocationStatus();

    closeCustomerLocationMap();

    alert(
        "Delivery location successfully selected!"
    );
}

// Close map
function closeCustomerLocationMap() {
    const modal = document.getElementById(
        "customer-location-modal"
    );

    if (modal) {
        modal.style.display = "none";
    }
}

// Show Track Order button
function showTrackOrderButton(trackingToken) {
    if (!trackingToken) return;

    localStorage.setItem(
        TRACKING_STORAGE_KEY,
        trackingToken
    );

    let trackButton = document.getElementById(
        "track-my-order-button"
    );

    if (!trackButton) {
        trackButton = document.createElement("button");

        trackButton.id = "track-my-order-button";
        trackButton.textContent =
            "📍 Track My Order";

        trackButton.style.position = "fixed";
        trackButton.style.bottom = "20px";
        trackButton.style.right = "20px";
        trackButton.style.zIndex = "9999";
        trackButton.style.padding = "15px 20px";
        trackButton.style.background = "#d9a928";
        trackButton.style.color = "#080808";
        trackButton.style.border = "none";
        trackButton.style.borderRadius = "10px";
        trackButton.style.fontSize = "16px";
        trackButton.style.fontWeight = "bold";
        trackButton.style.cursor = "pointer";
        trackButton.style.boxShadow =
            "0 4px 15px rgba(0,0,0,0.4)";

        trackButton.onclick = function() {
            openOrderTracking();
        };

        document.body.appendChild(trackButton);
    }

    trackButton.style.display = "block";
}

// Open tracking inside website
function openOrderTracking() {
    const trackingToken = localStorage.getItem(
        TRACKING_STORAGE_KEY
    );

    if (!trackingToken) {
        alert("No recent order tracking found.");
        return;
    }

    window.location.href =
        "track.html?token=" +
        encodeURIComponent(trackingToken);
}

// Add item to cart
function addToCart(name, price) {
    const existingItem = cart.find(
        item => item.name === name
    );

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            name,
            price,
            quantity: 1
        });
    }

    updateCart();

    alert(name + " added to cart!");
}

// Update cart display
function updateCart() {
    const cartItems = document.getElementById(
        "cart-items"
    );

    const cartTotal = document.getElementById(
        "cart-total"
    );

    if (!cartItems || !cartTotal) return;

    cartItems.innerHTML = "";

    if (cart.length === 0) {
        cartItems.innerHTML =
            "<p>Your cart is empty.</p>";

        cartTotal.textContent = "0";
        return;
    }

    let total = 0;

    cart.forEach((item, index) => {
        const itemTotal =
            item.price * item.quantity;

        total += itemTotal;

        const div = document.createElement("div");
        div.className = "cart-item";

        const name = document.createElement("h3");
        name.textContent = item.name;

        const price = document.createElement("p");

        price.textContent =
            "₹" + item.price +
            " × " + item.quantity +
            " = ₹" + itemTotal;

        const minusBtn = document.createElement("button");
        minusBtn.textContent = "−";

        minusBtn.onclick = function() {
            changeQuantity(index, -1);
        };

        const plusBtn = document.createElement("button");
        plusBtn.textContent = "+";

        plusBtn.onclick = function() {
            changeQuantity(index, 1);
        };

        const removeBtn = document.createElement("button");
        removeBtn.textContent = "Remove";

        removeBtn.onclick = function() {
            removeItem(index);
        };

        div.append(
            name,
            price,
            minusBtn,
            plusBtn,
            removeBtn
        );

        cartItems.appendChild(div);
    });

    cartTotal.textContent = total;
}

// Change quantity
function changeQuantity(index, amount) {
    cart[index].quantity += amount;

    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }

    updateCart();
}

// Remove item
function removeItem(index) {
    cart.splice(index, 1);

    updateCart();
}

// Checkout and save order
async function checkoutWhatsApp() {
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    const name = document.getElementById(
        "customer-name"
    ).value.trim();

    const phone = document.getElementById(
        "customer-phone"
    ).value.trim();

    const address = document.getElementById(
        "customer-address"
    ).value.trim();

    if (!name || !phone || !address) {
        alert("Please fill in all customer details!");
        return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
        alert(
            "Please enter a valid 10-digit mobile number!"
        );
        return;
    }

    // Require delivery location
    if (!selectedCustomerLocation) {
        alert(
            "Please choose your delivery location on the map first."
        );

        openCustomerLocationMap();
        return;
    }

    let total = 0;

    cart.forEach(item => {
        total += item.price * item.quantity;
    });

    const latitude =
        selectedCustomerLocation.latitude;

    const longitude =
        selectedCustomerLocation.longitude;

    const customerMapLink =
        "https://www.google.com/maps?q=" +
        latitude +
        "," +
        longitude;

    // Prepare WhatsApp order message
    let message = "NEW RESTAURANT ORDER\n\n";

    message += "Customer Name: " + name + "\n";
    message += "Mobile Number: " + phone + "\n";
    message += "Delivery Address: " + address + "\n";

    message +=
        "Customer Location: " +
        customerMapLink +
        "\n\n";

    message += "ORDER DETAILS:\n";

    cart.forEach(item => {
        message +=
            item.name +
            " x " + item.quantity +
            " = Rs. " +
            (item.price * item.quantity) +
            "\n";
    });

    message += "\nTotal Amount: Rs. " + total;

    message += "\n\nPlease confirm my order.";

    const whatsappURL =
        "https://wa.me/" +
        RESTAURANT_WHATSAPP +
        "?text=" +
        encodeURIComponent(message);

    // Open WhatsApp tab first
    const whatsappWindow = window.open(
        "about:blank",
        "_blank"
    );

    try {
        const response = await fetch(
            API_URL + "/api/orders",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    name,
                    phone,
                    address,
                    items: cart,
                    total,

                    // Customer location sent to backend
                    customerLocation: {
                        latitude,
                        longitude
                    }
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message ||
                "Order could not be saved."
            );
        }

        const trackingToken =
            data.order &&
            data.order.trackingToken;

        if (trackingToken) {
            showTrackOrderButton(
                trackingToken
            );
        }

        alert(
            "Order saved successfully!\n\n" +
            "Your delivery location has been saved.\n" +
            "You can track your order using the Track My Order button."
        );

        // Open WhatsApp
        if (whatsappWindow) {
            whatsappWindow.location.href =
                whatsappURL;
        } else {
            window.location.href =
                whatsappURL;
        }

        // Clear cart
        cart = [];

        updateCart();

    } catch (error) {
        if (whatsappWindow) {
            whatsappWindow.close();
        }

        alert(
            "Order save failed: " +
            error.message
        );

        console.error(error);
    }
}

// Restore tracking button and location UI
document.addEventListener(
    "DOMContentLoaded",
    function() {
        updateCart();

        createCustomerLocationUI();

        createCustomerLocationModal();

        const savedTrackingToken =
            localStorage.getItem(
                TRACKING_STORAGE_KEY
            );

        if (savedTrackingToken) {
            showTrackOrderButton(
                savedTrackingToken
            );
        }
    }
);
