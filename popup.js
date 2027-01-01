const preview = document.getElementById("color-preview");
const hexInput = document.getElementById("hex-value");
const nativePicker = document.getElementById("native-picker");
const rgbValue = document.getElementById("rgb-value");
const hslValue = document.getElementById("hsl-value");
const savedColors = document.getElementById("saved-colors");
const colorCount = document.getElementById("color-count");
const emptyState = document.getElementById("empty-state");
const toast = document.getElementById("toast");
const themeToggle = document.getElementById("theme-toggle");

const STORAGE_KEY = "saved_colors";
const THEME_KEY = "color_picker_theme";

let currentColor = "#9278E8";
let colors = [];
let toastTimeout;

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    const isDark = theme === "dark";
    const label = isDark ? "Switch to light mode" : "Switch to dark mode";

    themeToggle.textContent = isDark ? "☀" : "☾";
    themeToggle.title = label;
    themeToggle.setAttribute("aria-label", label);

    localStorage.setItem(THEME_KEY, theme);
}

themeToggle.addEventListener("click", () => {
    const theme = document.documentElement.dataset.theme;
    applyTheme(theme === "dark" ? "light" : "dark");
});

applyTheme(localStorage.getItem(THEME_KEY) || "light");

async function loadColors() {
    try {
        if (chrome.storage?.local) {
            const data = await chrome.storage.local.get(STORAGE_KEY);
            colors = data[STORAGE_KEY] || [];
        } else {
            colors = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        }
    } catch (error) {
        console.error("Failed to load saved colors:", error);
        colors = [];
    }

    renderColors();
}

async function saveColors() {
    try {
        if (chrome.storage?.local) {
            await chrome.storage.local.set({
                [STORAGE_KEY]: colors
            });
        } else {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(colors));
        }
    } catch (error) {
        console.error("Failed to save colors:", error);
        showToast("Could not save colors");
    }
}

function normalizeHex(value) {
    let hex = value.trim();

    if (!hex.startsWith("#")) {
        hex = `#${hex}`;
    }

    if (/^#[0-9a-f]{3}$/i.test(hex)) {
        hex = "#" + [...hex.slice(1)]
            .map(char => char + char)
            .join("");
    }

    return /^#[0-9a-f]{6}$/i.test(hex)
        ? hex.toUpperCase()
        : null;
}

function hexToRgb(hex) {
    const value = hex.slice(1);

    return {
        r: parseInt(value.slice(0, 2), 16),
        g: parseInt(value.slice(2, 4), 16),
        b: parseInt(value.slice(4, 6), 16)
    };
}

function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);

    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
        const delta = max - min;

        s = l > 0.5
            ? delta / (2 - max - min)
            : delta / (max + min);

        if (max === r) {
            h = (g - b) / delta + (g < b ? 6 : 0);
        } else if (max === g) {
            h = (b - r) / delta + 2;
        } else {
            h = (r - g) / delta + 4;
        }

        h /= 6;
    }

    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100)
    };
}

function updateColor(value) {
    const hex = normalizeHex(value);

    if (!hex) {
        showToast("Invalid HEX color");
        return false;
    }

    currentColor = hex;

    const { r, g, b } = hexToRgb(hex);
    const { h, s, l } = rgbToHsl(r, g, b);

    preview.style.backgroundColor = hex;
    hexInput.value = hex;
    nativePicker.value = hex;
    rgbValue.textContent = `${r}, ${g}, ${b}`;
    hslValue.textContent = `${h}, ${s}%, ${l}%`;

    return true;
}

document.getElementById("color-picker").addEventListener("click", async () => {
    if (!window.EyeDropper) {
        showToast("EyeDropper is not supported");
        return;
    }

    try {
        const result = await new EyeDropper().open();
        updateColor(result.sRGBHex);
        showToast("Color picked");
    } catch (error) {
        if (error.name !== "AbortError") {
            console.error("EyeDropper failed:", error);
            showToast("Could not pick color");
        }
    }
});

nativePicker.addEventListener("input", event => {
    updateColor(event.target.value);
});

hexInput.addEventListener("change", () => {
    if (!updateColor(hexInput.value)) {
        hexInput.value = currentColor;
    }
});

hexInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        hexInput.blur();
    }
});

async function copyColor(value) {
    try {
        await navigator.clipboard.writeText(value);
        showToast(`${value} copied`);
    } catch (error) {
        console.error("Copy failed:", error);
        showToast("Copy failed");
    }
}

document.getElementById("copy-hex").addEventListener("click", () => {
    copyColor(currentColor);
});

document.querySelectorAll(".format").forEach(button => {
    button.addEventListener("click", () => {
        const { r, g, b } = hexToRgb(currentColor);
        const { h, s, l } = rgbToHsl(r, g, b);

        const value = button.dataset.format === "rgb"
            ? `rgb(${r}, ${g}, ${b})`
            : `hsl(${h}, ${s}%, ${l}%)`;

        copyColor(value);
    });
});

function addColor() {
    colors.unshift(currentColor);
    colors = colors.slice(0, 18);

    saveColors();
    renderColors();
    showToast("Color saved!");
}

document.getElementById("save").addEventListener("click", addColor);

function renderColors() {
    savedColors.innerHTML = "";

    colors.forEach((color, index) => {
        const item = document.createElement("div");
        item.className = "saved-color";

        const swatch = document.createElement("button");
        swatch.type = "button";
        swatch.className = "swatch-copy";
        swatch.style.backgroundColor = color;
        swatch.title = `Copy ${color}`;
        swatch.setAttribute("aria-label", `Copy ${color}`);

        swatch.addEventListener("click", () => {
            updateColor(color);
            copyColor(color);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-color";
        deleteButton.textContent = "×";
        deleteButton.title = "Remove color";
        deleteButton.setAttribute("aria-label", `Remove ${color}`);

        deleteButton.addEventListener("click", () => {
            colors.splice(index, 1);
            saveColors();
            renderColors();
        });

        item.append(swatch, deleteButton);
        savedColors.appendChild(item);
    });

    colorCount.textContent = colors.length;
    emptyState.classList.toggle("hidden", colors.length > 0);
}

document.getElementById("clear-colors").addEventListener("click", async () => {
    if (colors.length === 0) {
        showToast("Collection is already empty");
        return;
    }

    colors = [];

    await saveColors();
    renderColors();
    showToast("Collection cleared");
});

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 1800);
}

updateColor(currentColor);
loadColors();