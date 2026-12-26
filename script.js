
const apiStatus = document.getElementById("api-status");
const collectionSelect = document.getElementById("collection-select");
const productSelect = document.getElementById("product-select");
const productDetails = document.getElementById("product-details");

let collectionRequestId = 0;
let productRequestId = 0;

/********************
* UTILITY FUNCTIONS *
********************/

// Copy text to clipboard with visual feedback.
async function copyToClipboard(text, iconElement) {
  try {
    await navigator.clipboard.writeText(text);

    const originalClass = iconElement.className;

    iconElement.className = iconElement.className.replace("bi-copy", "bi-check");
    iconElement.style.color = "#0369a1";

    setTimeout(() => {
      iconElement.className = originalClass;
      iconElement.style.color = "";
    }, 2000);

  } catch (error) {
    console.error(error.message);

    const textArea = document.createElement("textarea");

    textArea.value = text;

    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand("copy");
    document.body.removeChild(textArea);
  }
}

// Convert a collection name to a URL-friendly slug.
function createSlug(value) {
  return String(value)
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Format missing values for display.
function formatDisplayValue(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Unknown";
  }

  return String(value);
}

// Fetch JSON data and check HTTP response status.
async function fetchJson(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      "HTTP error " + response.status + ": " + url
    );
  }

  return await response.json();
}

// Display a message in the product details container.
function displayMessage(message) {
  productDetails.innerHTML = "";

  const messageElement = document.createElement("p");

  messageElement.textContent = message;

  productDetails.appendChild(messageElement);
}

// Reset the product selection.
function resetProductSelect(message) {
  productSelect.innerHTML = "";

  const defaultOption = document.createElement("option");

  defaultOption.value = "";
  defaultOption.textContent = message;

  productSelect.appendChild(defaultOption);
  productSelect.disabled = true;
}

/***********************
* API STATUS FUNCTIONS *
***********************/

// Update API status indicator with connection state and last update date.
function updateApiStatus(metadata) {
  let isOnline = false;
  let updatedAt = "unknown";

  apiStatus.innerHTML = "";

  if (metadata) {
    isOnline = true;

    const generatedAt = new Date(metadata.generated_at);

    if (!Number.isNaN(generatedAt.getTime())) {
      updatedAt = generatedAt.toLocaleDateString("en-US");
    }
  }

  // Create status dot indicator.
  const pointContainer = document.createElement("span");

  pointContainer.className = "relative";

  const staticDot = document.createElement("span");

  staticDot.className = "w-2 h-2 block rounded-full";

  if (isOnline) {
    staticDot.classList.add("bg-green-500");
  } else {
    staticDot.classList.add("bg-red-500");
  }

  pointContainer.appendChild(staticDot);

  // Create animated ping effect for status dot.
  const pingDot = document.createElement("span");

  pingDot.className = "w-2 h-2 absolute top-0 left-0 rounded-full animate-ping";

  if (isOnline) {
    pingDot.classList.add("bg-green-500");
  } else {
    pingDot.classList.add("bg-red-500");
  }

  pointContainer.appendChild(pingDot);

  apiStatus.appendChild(pointContainer);

  // Display status text.
  const statusText = document.createElement("span");

  statusText.className = "px-2 py-1 rounded";

  if (isOnline) {
    statusText.textContent = "ONLINE";
    statusText.classList.add("text-green-800", "bg-green-100");
  } else {
    statusText.textContent = "OFFLINE";
    statusText.classList.add("text-red-800", "bg-red-100");
  }

  apiStatus.appendChild(statusText);

  // Display last update date.
  const dashText = document.createTextNode("- Last update: ");

  apiStatus.appendChild(dashText);

  const dateText = document.createElement("span");

  dateText.textContent = updatedAt;

  apiStatus.appendChild(dateText);

  // Display total product count.
  if (isOnline && metadata.counts) {
    const productCount = document.createElement("span");

    productCount.textContent = "- Products: " + metadata.counts.products;

    apiStatus.appendChild(productCount);
  }
}

/*********************
* API DATA FUNCTIONS *
*********************/

// Load available collections from API metadata.
function loadCollections(metadata) {
  collectionSelect.innerHTML = "";

  const defaultOption = document.createElement("option");

  defaultOption.value = "";
  defaultOption.textContent = "Choose a collection";

  collectionSelect.appendChild(defaultOption);

  for (const collectionName in metadata.collections) {
    const option = document.createElement("option");

    option.value = createSlug(collectionName);
    option.textContent = collectionName;

    collectionSelect.appendChild(option);
  }

  collectionSelect.disabled = false;
}

// Load products for the selected collection.
async function loadProducts(collectionSlug, requestId) {
  try {
    const products = await fetchJson(
      "./api/v1/collections/" + collectionSlug + ".json"
    );

    if (requestId !== collectionRequestId) {
      return;
    }

    resetProductSelect("Choose a product");

    for (const productData of products) {
      const option = document.createElement("option");

      option.value = productData.id;
      option.textContent =
        productData.number +
        " - " +
        formatDisplayValue(productData.name);

      productSelect.appendChild(option);
    }

    productSelect.disabled = false;

    displayMessage("No product selected.");

  } catch (error) {
    console.error(error.message);

    if (requestId !== collectionRequestId) {
      return;
    }

    resetProductSelect("Unable to load products");
    displayMessage("Unable to load products.");
  }
}

// Fetch single product data by ID.
async function loadSingleProduct(productId) {
  return await fetchJson(
    "./api/v1/products/" + productId + ".json"
  );
}

/****************************
* PRODUCT DISPLAY FUNCTIONS *
****************************/

// Create a product information list item.
function createProductInfoItem(label, value) {
  const listItem = document.createElement("li");
  const labelElement = document.createElement("span");

  labelElement.className = "font-semibold";
  labelElement.textContent = label + ": ";

  listItem.appendChild(labelElement);

  const valueElement = document.createTextNode(
    formatDisplayValue(value)
  );

  listItem.appendChild(valueElement);

  return listItem;
}

// Create an image placeholder.
function createImagePlaceholder() {
  const placeholder = document.createElement("div");

  placeholder.className = "w-full h-72 flex flex-col justify-center items-center gap-2 text-slate-400 rounded-lg bg-slate-100";

  const icon = document.createElement("i");

  icon.className = "bi bi-image text-3xl";

  const message = document.createElement("p");

  message.textContent = "Image unavailable.";

  placeholder.appendChild(icon);
  placeholder.appendChild(message);

  return placeholder;
}

// Display the selected product details.
async function displayProductDetails(productId, requestId) {
  try {
    const productData = await loadSingleProduct(productId);

    if (requestId !== productRequestId) {
      return;
    }

    productDetails.innerHTML = "";

    // Create product information list.
    const productInfoList = document.createElement("ul");

    productInfoList.className = "w-full";

    const productInfo = [
      ["ID", productData.id],
      ["Range", productData.range],
      ["Reference", productData.reference],
      ["Number", productData.number],
      ["Name", productData.name],
      ["Quote", productData.quote],
      ["Ink color", productData.ink_color],
      ["Collection", productData.collection],
      ["Release year", productData.release_year],
      ["Edition", productData.edition],
      ["Set", productData.set]
    ];

    for (const [label, value] of productInfo) {
      const listItem = createProductInfoItem(label, value);

      productInfoList.appendChild(listItem);
    }

    // Display notes only when available.
    if (productData.notes) {
      const notesItem = createProductInfoItem(
        "Notes",
        productData.notes
      );

      productInfoList.appendChild(notesItem);
    }

    productDetails.appendChild(productInfoList);

    // Create product image container.
    const imageContainer = document.createElement("div");

    imageContainer.className = "w-full mx-auto my-auto flex justify-center items-center";

    if (productData.image) {
      const productImage = document.createElement("img");

      productImage.className = "w-full h-72 object-contain rounded-lg cursor-zoom-in";
      productImage.src = productData.image;
      productImage.alt = formatDisplayValue(productData.name);
      productImage.loading = "lazy";

      // Display a placeholder if the image cannot be loaded.
      productImage.addEventListener("error", () => {
        imageContainer.innerHTML = "";

        imageContainer.appendChild(
          createImagePlaceholder()
        );
      });

      // Open the original product image.
      const imageLink = document.createElement("a");

      imageLink.className = "w-full";
      imageLink.href = productData.image;
      imageLink.target = "_blank";
      imageLink.rel = "noopener noreferrer";
      imageLink.title = "View original image";

      imageLink.appendChild(productImage);

      imageContainer.appendChild(imageLink);

    } else {
      imageContainer.appendChild(
        createImagePlaceholder()
      );
    }

    productDetails.appendChild(imageContainer);

  } catch (error) {
    console.error(error.message);

    if (requestId !== productRequestId) {
      return;
    }

    displayMessage("Unable to load product details.");
  }
}

/******************
* EVENT LISTENERS *
******************/

// Handle collection selection changes.
collectionSelect.addEventListener("change", () => {
  collectionRequestId++;
  productRequestId++;

  if (collectionSelect.value) {
    resetProductSelect("Loading products...");
    displayMessage("Loading products...");

    loadProducts(
      collectionSelect.value,
      collectionRequestId
    );

  } else {
    resetProductSelect("First, choose a collection");
    displayMessage("No collection selected.");
  }
});

// Handle product selection changes.
productSelect.addEventListener("change", () => {
  productRequestId++;

  if (productSelect.value) {
    displayMessage("Loading product details...");

    displayProductDetails(
      productSelect.value,
      productRequestId
    );

  } else {
    displayMessage("No product selected.");
  }
});

/*****************
* INITIALIZATION *
*****************/

// Initialize the application.
async function initializeApplication() {
  try {
    const metadata = await fetchJson("./api/v1/meta.json");

    updateApiStatus(metadata);
    loadCollections(metadata);

  } catch (error) {
    console.error(error.message);

    updateApiStatus(null);

    displayMessage("The API is currently unavailable.");
  }
}

initializeApplication();
