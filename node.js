// Default properties
let properties = [
  {
    title: "Modern Apartment",
    location: "New York",
  price: "₹1200/month",
    details: "2 BHK with balcony and parking",
    owner: "John Doe",
    image: "https://via.placeholder.com/400x250?text=Apartment"
  },
  {
    title: "Cozy Studio",
    location: "Los Angeles",
  price: "₹900/month",
    details: "Compact studio perfect for students",
    owner: "Sarah Lee",
    image: "https://via.placeholder.com/400x250?text=Studio"
  },
  {
    title: "Luxury Villa",
    location: "Miami",
  price: "₹2500/month",
    details: "4 BHK villa with pool & garden",
    owner: "Michael Smith",
    image: "https://via.placeholder.com/400x250?text=Villa"
  }
];

// Display properties
function displayProperties(list) {
  const container = document.getElementById("propertyList");
  container.innerHTML = "";

  list.forEach(p => {
    const div = document.createElement("div");
    div.className = "property";
    div.innerHTML = `
      <img src="${p.image || 'https://via.placeholder.com/400x250?text=No+Image'}" alt="${p.title}">
      <h3>${p.title}</h3>
      <p><strong>Location:</strong> ${p.location}</p>
      <p><strong>Price:</strong> ${p.price}</p>
      <p><strong>Details:</strong> ${p.details}</p>
      <p><strong>Owner:</strong> ${p.owner}</p>
    `;
    container.appendChild(div);
  });
}

// Add property
function addProperty() {
  const owner = document.getElementById("ownerName").value;
  const title = document.getElementById("title").value;
  const location = document.getElementById("location").value;
  const price = document.getElementById("price").value;
  const details = document.getElementById("details").value;
  const imageUrl = document.getElementById("imageUrl").value;

  if (owner && title && location && price) {
    properties.push({
      title,
      location,
      price,
      details,
      owner,
      image: imageUrl || "https://via.placeholder.com/400x250?text=New+Property"
    });

    displayProperties(properties);

    // Clear inputs
    document.getElementById("ownerName").value = "";
    document.getElementById("title").value = "";
    document.getElementById("location").value = "";
    document.getElementById("price").value = "";
    document.getElementById("details").value = "";
    document.getElementById("imageUrl").value = "";
  }
}

// Search properties
document.getElementById("searchInput").addEventListener("input", function () {
  const keyword = this.value.toLowerCase();
  const filtered = properties.filter(
    p =>
      p.title.toLowerCase().includes(keyword) ||
      p.location.toLowerCase().includes(keyword) ||
      p.price.toLowerCase().includes(keyword) ||
      p.details.toLowerCase().includes(keyword)
  );
  displayProperties(filtered);
});

// Mobile navbar toggle
document.querySelector(".menu-toggle").addEventListener("click", () => {
  document.querySelector(".nav-links").classList.toggle("active");
});

// Initial load
displayProperties(properties);
