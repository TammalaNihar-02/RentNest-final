// ================== CONFIG ==================
const API_URL = "http://127.0.0.1:5000/api";

// ================== LOGOUT ==================
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  alert("✅ Logged out successfully!");
  window.location.href = "login.html";
}

// ================== ADD PROPERTY ==================
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  const addPropertyForm = document.getElementById("addPropertyForm");

  // Handle authentication UI
  const loginLink = document.getElementById("loginLink");
  const registerLink = document.getElementById("registerLink");
  const logoutBtn = document.getElementById("logoutBtn");
  const adminLink = document.getElementById("adminLink");

  // Debug log to check values
  console.log("Auth state:", { token, user });

  if (token && user) {
    if (loginLink) loginLink.style.display = "none";
    if (registerLink) registerLink.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "inline-block";
    if (adminLink && user.role === 'admin') adminLink.style.display = 'inline-block';
    else if (adminLink) adminLink.style.display = 'none';
    
    // Add user name to nav if you want to show who is logged in
    const navLinks = document.querySelector(".nav-links");
    if (navLinks) {
      const userInfo = document.createElement("li");
      userInfo.innerHTML = `<span style="color: #1e3a8a;">👤 ${user.name}</span>`;
      navLinks.insertBefore(userInfo, logoutBtn.parentElement);
    }
  } else {
    if (loginLink) loginLink.style.display = "inline-block";
    if (registerLink) registerLink.style.display = "inline-block";
    if (logoutBtn) logoutBtn.style.display = "none";
    if (adminLink) adminLink.style.display = 'none';
  }

  // Add logout handler
  logoutBtn.addEventListener("click", (e) => {
    e.preventDefault();
    logout();
  });

  // Mobile menu toggle (animate open/close)
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  menuToggle?.addEventListener('click', () => {
    navLinks?.classList.toggle('active');
    menuToggle.classList.toggle('open');
  });

// ================== ADD PROPERTY FUNCTION ==================
async function addProperty() {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  if (!token || !user) {
    alert("❌ Please login first");
    window.location.href = "login.html";
    return;
  }

  if (user.role !== "owner") {
    alert("❌ Only owners can add properties");
    return;
  }

  // Get form values
  const title = document.getElementById("title").value.trim();
  const location = document.getElementById("location").value.trim();
  const price = document.getElementById("price").value.trim();
  const imageUrl = document.getElementById("imageUrl").value.trim();
  const details = document.getElementById("details").value.trim();

  // Validate inputs
  if (!title) {
    alert("❌ Title is required");
    return;
  }
  if (!location) {
    alert("❌ Location is required");
    return;
  }
  if (!price || isNaN(parseFloat(price))) {
    alert("❌ Please enter a valid price");
    return;
  }

  const propertyData = {
    title,
    location,
    price: parseFloat(price),
    image_url: imageUrl || "https://via.placeholder.com/300",
    details
  };

  try {
    const res = await fetch(`${API_URL}/properties`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(propertyData)
    });

    const data = await res.json();
    if (data.success) {
      alert("✅ Property added successfully!");
      // Clear form
      document.getElementById("title").value = "";
      document.getElementById("location").value = "";
      document.getElementById("price").value = "";
      document.getElementById("imageUrl").value = "";
      document.getElementById("details").value = "";
      // Reload properties list
      loadProperties();
    } else {
      alert("❌ " + (data.message || "Failed to add property"));
    }
  } catch (err) {
    alert("⚠ Server error: " + err.message);
  }
}

  // Handle Add Property section visibility
  const addPropertySection = document.querySelector("#add-property");
  const addPropertyNav = document.querySelector('a[href="#add-property"]').parentElement;
  
  if (token && user && user.role === "owner") {
    if (addPropertySection) addPropertySection.style.display = "block";
    if (addPropertyNav) addPropertyNav.style.display = "block";
  } else {
    if (addPropertySection) addPropertySection.style.display = "none";
    if (addPropertyNav) addPropertyNav.style.display = "none";
  }
  const addSection = document.querySelector("#add-property .form-box");
  if (addSection && (!user || user.role !== "owner")) {
    addSection.style.display = "none";
  }

  // Add property handler
  if (addSection) {
    const addBtn = addSection.querySelector("button");
    addBtn.addEventListener("click", async () => {
      if (!token) return alert("❌ Please login first");
      if (user?.role !== "owner") return alert("❌ Only owners can add properties");

      // Get form values
      const title = document.getElementById("title").value.trim();
      const location = document.getElementById("location").value.trim();
      const price = document.getElementById("price").value.trim();
      const imageUrl = document.getElementById("imageUrl").value.trim();
      const details = document.getElementById("details").value.trim();

      // Validate inputs
      if (!title) return alert("❌ Title is required");
      if (!location) return alert("❌ Location is required");
      if (!price || isNaN(price) || price <= 0) return alert("❌ Please enter a valid price");

      // Normalize image URL: if owner enters protocol-less URL like example.com/img.jpg, prepend https://
      let normalizedImage = imageUrl || "https://via.placeholder.com/300";
      if (normalizedImage && !/^https?:\/\//i.test(normalizedImage)) {
        normalizedImage = 'https://' + normalizedImage;
      }

      const propertyData = {
        title,
        location,
        price: Number(price),
        image_url: normalizedImage,
        details,
      };

      try {
        const res = await fetch(`${API_URL}/properties`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(propertyData),
        });

        const data = await res.json();
        if (data.success) {
          alert("✅ Property added successfully!");
          loadProperties();
        } else {
          alert("❌ " + (data.message || "Failed to add property"));
        }
      } catch (err) {
        alert("⚠ Server error: " + err.message);
      }
    });
  }
});

// ================== LOAD PROPERTIES ==================
async function loadProperties() {
  try {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user"));

    // Build query string from filters
    const search = document.getElementById("searchInput")?.value?.trim() || "";
    const filterLocation = document.getElementById("filterLocation")?.value?.trim() || "";
    const minPrice = document.getElementById("filterMinPrice")?.value?.trim() || "";
    const maxPrice = document.getElementById("filterMaxPrice")?.value?.trim() || "";
    const status = document.getElementById("filterStatus")?.value || "";

    const params = new URLSearchParams();
    if (search) params.append("search", search);
    if (filterLocation) params.append("location", filterLocation);
    if (minPrice) params.append("minPrice", minPrice);
    if (maxPrice) params.append("maxPrice", maxPrice);
    if (status) params.append("status", status);

    const url = `${API_URL}/properties?${params.toString()}`;

    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    const data = await res.json();
    if (!data.success) return alert("❌ " + (data.message || "Failed to load properties"));

    const propertyList = document.getElementById("propertyList");
    if (!propertyList) return;

    const searchInput = document.getElementById("searchInput");
    let properties = data.data;

    // Wire search to re-fetch with query (debounce simple)
    let searchTimer;
    searchInput?.addEventListener("input", (e) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => loadProperties(), 400);
    });

    // Apply / Reset filter buttons
    const applyBtn = document.getElementById("applyFilters");
    const resetBtn = document.getElementById("resetFilters");
    applyBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      loadProperties();
    });
    resetBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      document.getElementById("filterLocation").value = "";
      document.getElementById("filterMinPrice").value = "";
      document.getElementById("filterMaxPrice").value = "";
      document.getElementById("filterStatus").value = "";
      document.getElementById("searchInput").value = "";
      loadProperties();
    });

    renderProperties(properties, user);
  } catch (err) {
    console.error(err);
    alert("❌ Could not connect to server");
  }
}

// ================== RENDER PROPERTIES ==================
function renderProperties(properties, user) {
  const propertyList = document.getElementById("propertyList");
  propertyList.innerHTML = properties
    .map((p) => {
      let actions = "";

      if (user?.role === "tenant" && p.status === "available") {
        actions = `<button onclick="sendInquiry('${p._id}')">📩 Send Inquiry</button>`;
      }

      if (
        user?.role === "owner" &&
        (p.owner_id?._id === user.id || p.owner_id === user.id) &&
        p.status === "available"
      ) {
        actions += `<button onclick="markAsRented('${p._id}')">✅ Mark as Rented</button>`;
      }

      const statusBadge =
        p.status === "rented"
          ? `<span style="color: red; font-weight: bold;">🔴 Rented</span>`
          : `<span style="color: green; font-weight: bold;">🟢 Available</span>`;

      return `
        <div class="property-card">
          <img src="${p.image_url}" alt="${p.title}" onerror="this.onerror=null;this.src='https://via.placeholder.com/400x250?text=No+Image';">
          <h3>${p.title}</h3>
          <p><strong>Location:</strong> ${p.location}</p>
          <p><strong>Price:</strong> ₹${p.price}</p>
          <p>${p.details || ""}</p>
          <p><strong>Status:</strong> ${statusBadge}</p>
          ${actions}
        </div>
      `;
    })
    .join("");
}

// ================== SEND INQUIRY ==================
async function sendInquiry(propertyId) {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  if (!token || user?.role !== "tenant") return alert("❌ Login as tenant to send inquiries");

  const message = prompt("Enter your inquiry message:");
  if (!message) return;

  try {
    const res = await fetch(`${API_URL}/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ property_id: propertyId, message }),
    });

    const data = await res.json();
    alert(data.success ? data.message : "❌ " + (data.message || "Inquiry failed"));
  } catch (err) {
    alert("⚠ Server error: " + err.message);
  }
}

// ================== MARK AS RENTED ==================
async function markAsRented(propertyId) {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  if (!token || user?.role !== "owner") return alert("❌ Only owners can update property status!");

  try {
    const res = await fetch(`${API_URL}/properties/${propertyId}/rent`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();
    if (data.success) {
      alert("✅ Property marked as rented!");
      loadProperties();
    } else {
      alert("❌ " + (data.message || "Update failed"));
    }
  } catch (err) {
    alert("⚠ Server error: " + err.message);
  }
}

// ================== REGISTER ==================
document.getElementById("registerForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const user = {
    name: document.getElementById("name").value,
    email: document.getElementById("email").value,
    password: document.getElementById("password").value,
    role: document.getElementById("role").value,
  };

  try {
    const res = await fetch(`${API_URL}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });

    const data = await res.json();
    if (data.success) {
      alert("✅ Registration successful!");
      window.location.href = "login.html";
    } else alert("❌ " + (data.message || "Registration failed"));
  } catch (err) {
    alert("⚠ Server error: " + err.message);
  }
});

// ================== LOGIN ==================
document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const msg = document.getElementById("message");

  try {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    if (data.success) {
      localStorage.setItem("token", data.data.token);
      localStorage.setItem("user", JSON.stringify(data.data.user));
      msg.textContent = data.message || "✅ Login successful!";
      msg.style.color = "green";
      setTimeout(() => (window.location.href = "index.html"), 1000);
    } else {
      msg.textContent = "❌ " + (data.message || "Login failed");
      msg.style.color = "red";
    }
  } catch (err) {
    msg.textContent = "❌ Network error: " + err.message;
    msg.style.color = "red";
  }
});

// ================== NAVBAR ==================
function updateNavbar() {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  const loginLink = document.getElementById("loginLink");
  const registerLink = document.getElementById("registerLink");
  const logoutBtn = document.getElementById("logoutBtn");

  if (token && user) {
    if (loginLink) loginLink.style.display = "none";
    if (registerLink) registerLink.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "inline-block";
  } else {
    if (loginLink) loginLink.style.display = "inline-block";
    if (registerLink) registerLink.style.display = "inline-block";
    if (logoutBtn) logoutBtn.style.display = "none";
  }
}

// ================== LOGOUT ==================
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  updateNavbar();
  window.location.href = "index.html";
}

// ================== ON PAGE LOAD ==================
window.onload = function () {
  updateNavbar();
  loadProperties();

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) logoutBtn.addEventListener("click", (e) => {
    e.preventDefault();
    logout();
  });
};
