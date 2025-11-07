const savedColorText = document.getElementById("saved-color-text");
const colorPicker = document.getElementById("color-picker");
const savedColor = document.getElementById("saved-color");
const saveButton = document.getElementById("save");
const deleteButton = document.getElementById("delete");
const listContainer = document.getElementById("list");

const initEyeDropper = async () => {
  if (!("EyeDropper" in window)) {
    alert("Your browser doesn't support the EyeDropper API!");
    return;
  }
  const eyeDropper = new EyeDropper();
  try {
    const colorValue = await eyeDropper.open();
    const hexValue = colorValue.sRGBHex.toUpperCase();
    colorPicker.textContent = hexValue;
    colorPicker.style.backgroundColor = hexValue;
  } catch (err) {
    console.error("Eyedropper canceled or failed:", err);
  }
};

colorPicker.addEventListener("click", initEyeDropper);

window.onload = () => {
  loadSavedColors();
};

saveButton.addEventListener("click", function () {
  const hexValue = colorPicker.textContent;
  saveColor(hexValue);
  appendSavedColor(hexValue);
});

const saveColor = (hexValue) => {
  const savedColors = getSavedColors();
  savedColors.push(hexValue);
  localStorage.setItem("savedColors", JSON.stringify(savedColors));
};

const removeColor = (hexValue) => {
  let savedColors = getSavedColors();
  savedColors = savedColors.filter((color) => color !== hexValue);
  localStorage.setItem("savedColors", JSON.stringify(savedColors));
};

const getSavedColors = () => {
  return JSON.parse(localStorage.getItem("savedColors")) || [];
};

const loadSavedColors = () => {
  const savedColors = getSavedColors();
  savedColors.forEach(appendSavedColor);
};

const appendSavedColor = (hexValue) => {
  const savedColorDiv = document.createElement("div");
  savedColorDiv.classList.add("saved-color");
  savedColorDiv.innerHTML = `<span class="saved-color-text">${hexValue}</span><button class="delete">delete</button>`;
  savedColorDiv.style.backgroundColor = hexValue;
  listContainer.appendChild(savedColorDiv);
  const deleteButtonInSavedColor = savedColorDiv.querySelector(".delete");
  deleteButtonInSavedColor.addEventListener("click", function () {
    savedColorDiv.remove();
    removeColor(hexValue);
  });
};
