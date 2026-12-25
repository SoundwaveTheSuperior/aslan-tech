"use strict";

const LOCAL_API = "/api/products";
const EXTERNAL_API = "/api/external-products";

let localProducts = [];
let externalProducts = [];

let localError = false;
let partnerOnline = false;
let partnerLoading = true;
let toastTimer;

const get = id => document.getElementById(id);

const modal = get("productModal");
const form = get("productForm");

const formError = document.createElement("p");
formError.className = "form-error";
formError.setAttribute("role", "alert");

form.querySelector(".modal-actions").before(formError);

// API REQUESTS

async function request(url, options = {}) {

    if (options.method && options.method !== "GET") {
        await refreshSession();
        if (!session?.admin) {
            alert("Please sign in as an administrator.");
            location.assign("/login");
            throw new Error("Admin login required");
        }
        options.headers = {...options.headers, [session.header]: session.token};
        options.redirect = "error";
    }
    const response = await fetch(url, options);

    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

// LOAD LOCAL PRODUCTS

async function loadLocalProducts() {

    try {

        const data = await request(LOCAL_API);

        if (!Array.isArray(data)) {
            throw new Error("Invalid product data");
        }

        localProducts = data;
        localError = false;

    } catch (error) {

        console.error("Local API error:", error);

        localError = true;
        localProducts = [];

    }

    updateCategories();
    updateStatistics();
    renderProducts();
}

// LOAD EXTERNAL PRODUCTS

async function loadExternalProducts() {

    partnerLoading = true;

    updateStatistics();
    renderProducts();

    try {

        const data = await request(EXTERNAL_API, {
            signal: AbortSignal.timeout(10000)
        });

        if (!Array.isArray(data)) {
            throw new Error("Invalid partner data");
        }

        externalProducts = data;
        partnerOnline = true;

    } catch (error) {

        console.warn("Partner API unavailable:", error);

        externalProducts = [];
        partnerOnline = false;

    } finally {

        partnerLoading = false;

        updateCategories();
        updateStatistics();
        renderProducts();
    }
}

// UPDATE STATISTICS

function updateStatistics() {

    get("localCount").textContent =
        localError ? "—" : localProducts.length;

    get("externalCount").textContent =
        partnerOnline && !partnerLoading
            ? externalProducts.length
            : "—";

    const totalStock = localProducts.reduce(
        (total, product) => total + Number(product.stock || 0),
        0
    );

    get("stockCount").textContent =
        localError ? "—" : totalStock;

    const status = get("partnerStatus");

    if (partnerLoading) {

        status.textContent = "Checking...";
        status.className = "status";

    } else if (partnerOnline) {

        status.textContent = "Online";
        status.className = "status online";

    } else {

        status.textContent = "Offline";
        status.className = "status offline";
    }
}

// CATEGORY FILTER

function updateCategories() {

    const filter = get("categoryFilter");
    const previousValue = filter.value;

    const categories = [
        ...new Set(
            [...localProducts, ...externalProducts]
                .map(product => product.category)
                .filter(Boolean)
        )
    ].sort();

    filter.replaceChildren();

    filter.add(new Option("All Categories", "all"));

    categories.forEach(category => {
        filter.add(new Option(category, category));
    });

    if (categories.includes(previousValue)) {
        filter.value = previousValue;
    }
}

// SEARCH AND SORT

function filterProducts(products) {

    const search = get("searchInput")
        .value.trim().toLowerCase();

    const category = get("categoryFilter").value;
    const sort = get("sortFilter").value;

    const result = products.filter(product => {

        const searchableText = [
            product.name,
            product.category,
            product.description
        ].join(" ").toLowerCase();

        const matchesSearch =
            searchableText.includes(search);

        const matchesCategory =
            category === "all" ||
            product.category === category;

        return matchesSearch && matchesCategory;
    });

    if (sort === "low") {
        result.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
        result.sort((a, b) => b.price - a.price);
    }

    if (sort === "name") {
        result.sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }

    return result;
}

// CREATE HTML ELEMENTS

function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

// FORMAT PRICE

function formatPrice(price, currency = "USD") {

    try {

        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: currency || "USD"
        }).format(price);

    } catch {

        return Number(price).toFixed(2) + " USD";
    }
}

// PRODUCT IMAGE

function createProductImage(product, external) {

    const container = createElement(
        "div",
        "product-image"
    );

    const placeholder = createElement(
        "div",
        "image-placeholder",
        external ? "PS" : "AT"
    );

    if (!product.imageUrl) {
        container.append(placeholder);
        return container;
    }

    try {

        const url = new URL(product.imageUrl);

        if (!["https:", "http:"].includes(url.protocol)) {
            throw new Error("Invalid image URL");
        }

        const image = document.createElement("img");

        image.src = url.href;
        image.alt = product.name;
        image.loading = "lazy";
        image.referrerPolicy = "no-referrer";

        image.addEventListener("error", () => {
            container.replaceChildren(placeholder);
        });

        container.append(image);

    } catch {

        container.append(placeholder);
    }

    return container;
}

// PRODUCT CARD

function createProductCard(product, external = false) {

    const card = createElement(
        "article",
        "product-card"
    );

    const image = createProductImage(product, external);

    const info = createElement(
        "div",
        "product-info"
    );

    const category = createElement(
        "span",
        "product-category",
        product.category
    );

    const name = createElement(
        "h3",
        "",
        product.name
    );

    const description = createElement(
        "p",
        "product-description",
        product.description || "No description available."
    );

    const bottom = createElement(
        "div",
        "product-bottom"
    );

    const price = createElement(
        "span",
        "product-price",
        formatPrice(product.price, product.currency)
    );

    const stock = createElement(
        "span",
        product.stock > 0
            ? "stock"
            : "stock out-of-stock",
        product.stock > 0
            ? `${product.stock} in stock`
            : "Out of stock"
    );

    bottom.append(price, stock);

    info.append(
        category,
        name,
        description,
        bottom
    );

    // Only local products can be modified

    if (!external && session?.admin) {

        const actions = createElement(
            "div",
            "product-actions"
        );

        const editButton = createElement(
            "button",
            "edit-btn",
            "Edit"
        );

        const deleteButton = createElement(
            "button",
            "delete-btn",
            "Delete"
        );

        editButton.addEventListener("click", () => {
            openEditModal(product);
        });

        deleteButton.addEventListener("click", () => {
            deleteProduct(product);
        });

        actions.append(editButton, deleteButton);

        info.append(actions);
    }

    card.append(image, info);

    return card;
}

// DISPLAY PRODUCTS

function renderProducts() {

    const localContainer = get("localProducts");
    const externalContainer = get("externalProducts");

    localContainer.replaceChildren();
    externalContainer.replaceChildren();

    const filteredLocal = filterProducts(localProducts);

    const filteredExternal = filterProducts(externalProducts);

    // Local products

    if (localError) {

        showError(
            localContainer,
            "Unable to load local products.",
            loadLocalProducts
        );

    } else if (filteredLocal.length === 0) {

        localContainer.append(
            createElement(
                "div",
                "empty-state",
                localProducts.length === 0
                    ? "No products available yet."
                    : "No matching products found."
            )
        );

    } else {

        filteredLocal.forEach(product => {
            localContainer.append(
                createProductCard(product)
            );
        });
    }

    // External products

    if (partnerLoading) {

        externalContainer.append(
            createElement(
                "div",
                "loading",
                "Connecting to Pixel Store..."
            )
        );

    } else if (!partnerOnline) {

        showError(
            externalContainer,
            "Pixel Store is temporarily unavailable. "
            + "Our local store remains fully operational.",
            loadExternalProducts
        );

    } else if (filteredExternal.length === 0) {

        externalContainer.append(
            createElement(
                "div",
                "empty-state",
                externalProducts.length === 0
                    ? "No partner products available."
                    : "No matching partner products found."
            )
        );

    } else {

        filteredExternal.forEach(product => {
            externalContainer.append(
                createProductCard(product, true)
            );
        });
    }
}

// ERROR MESSAGE

function showError(container, message, retryFunction) {

    const box = createElement(
        "div",
        "error-state"
    );

    const text = createElement(
        "p",
        "",
        message
    );

    const button = createElement(
        "button",
        "secondary-btn",
        "Retry Connection"
    );

    button.addEventListener("click", retryFunction);

    box.append(text, button);

    container.append(box);
}

// ADD PRODUCT MODAL

function openAddModal() {

    form.reset();

    get("productId").value = "";
    get("description").value = "";

    get("modalTitle").textContent = "Add Product";

    formError.textContent = "";

    modal.showModal();
}

// EDIT PRODUCT MODAL

function openEditModal(product) {

    form.reset();

    get("modalTitle").textContent = "Edit Product";

    get("productId").value = product.id;
    get("name").value = product.name;
    get("price").value = product.price;
    get("stock").value = product.stock;

    get("description").value =
        product.description || "";

    get("imageUrl").value =
        product.imageUrl || "";

    const categorySelect = get("category");

    const exists = Array.from(categorySelect.options)
        .some(option => option.value === product.category);

    if (!exists) {
        categorySelect.add(
            new Option(product.category, product.category)
        );
    }

    categorySelect.value = product.category;

    formError.textContent = "";

    modal.showModal();
}

// SAVE PRODUCT

async function saveProduct(event) {

    event.preventDefault();

    const id = get("productId").value;

    const product = {

        name: get("name").value.trim(),

        category: get("category").value,

        price: Number(get("price").value),

        currency: "USD",

        stock: Number(get("stock").value),

        description: get("description").value.trim(),

        imageUrl: get("imageUrl").value.trim()
    };

    if (!product.name || !product.category) {
        formError.textContent =
            "Please enter a product name and category.";
        return;
    }

    if (product.price <= 0 ||
        product.stock < 0 ||
        !Number.isInteger(product.stock)) {

        formError.textContent =
            "Please enter a valid price and stock.";

        return;
    }

    const url = id
        ? `${LOCAL_API}/${id}`
        : LOCAL_API;

    const method = id ? "PUT" : "POST";

    const saveButton = form.querySelector(
        'button[type="submit"]'
    );

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    formError.textContent = "";

    try {

        await request(url, {

            method: method,

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(product)
        });

        modal.close();

        showToast(
            id
                ? "Product updated successfully!"
                : "Product added successfully!"
        );

        await loadLocalProducts();

    } catch (error) {

        console.error("Save error:", error);

        formError.textContent =
            "Unable to save product. Check the entered information.";

    } finally {

        saveButton.disabled = false;
        saveButton.textContent = "Save Product";
    }
}

// DELETE PRODUCT

async function deleteProduct(product) {

    const confirmed = confirm(
        `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) {
        return;
    }

    try {

        await request(`${LOCAL_API}/${product.id}`, {
            method: "DELETE"
        });

        showToast("Product deleted successfully!");

        await loadLocalProducts();

    } catch (error) {

        console.error("Delete error:", error);

        showToast("Unable to delete product.", true);
    }
}

// NOTIFICATIONS

function showToast(message, isError = false) {

    const toast = get("toast");

    clearTimeout(toastTimer);

    toast.textContent = message;

    toast.className = isError
        ? "toast show error"
        : "toast show";

    toastTimer = setTimeout(() => {
        toast.className = "toast";
    }, 3500);
}

// EVENT LISTENERS

get("addProductBtn").addEventListener(
    "click",
    openAddModal
);

get("closeModal").addEventListener("click", () => {
    modal.close();
});

get("cancelBtn").addEventListener("click", () => {
    modal.close();
});

form.addEventListener("submit", saveProduct);

get("searchInput").addEventListener(
    "input",
    renderProducts
);

get("categoryFilter").addEventListener(
    "change",
    renderProducts
);

get("sortFilter").addEventListener(
    "change",
    renderProducts
);

let session = null;
async function refreshSession() {
    try {
        session = await request("/api/auth/status", {cache: "no-store"});
    } catch {
        session = null;
    }
    const admin = session?.admin === true;
    get("addProductBtn").hidden = !admin;
    get("signin").hidden = admin;
    get("signout").hidden = !admin;
    get("signout").querySelector("input").value = session?.token || "";
    renderProducts();
}
window.addEventListener("pageshow", () => refreshSession());

// INITIALIZE APPLICATION

loadLocalProducts();
loadExternalProducts();