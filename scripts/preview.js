const finalStripImg = document.getElementById("finalStrip");
const frameOptionsDiv = document.getElementById("frameOptions");
const photoCanvas = document.getElementById("photoCanvas");
const ctx = photoCanvas.getContext("2d");

// variables to store selected frame, filters and captured photos
let selectedFrameSrc = null;
let capturedPhotos = []; // array for storing captured photostrip
let selectedFilter = "none";

// function to initialise the preview page and its contents
function initializePreview() {
  populateFrameOptions();
  populateFilterOptions();
  loadInitialPhotos();
}

// function to load initial photos from IndexedDB
function loadInitialPhotos() {
  // open the IndexedDB database
  const request = indexedDB.open("SnapifyDB", 1);

  request.onerror = (event) => {
    console.error("Database error:", event.target.error);
    document.body.innerHTML = "<p>Error accessing photo database. Please go back and try again.</p>";
  };

  request.onsuccess = (event) => {
    const db = event.target.result;
    const transaction = db.transaction(["photos"], "readonly");
    const store = transaction.objectStore("photos");
    const getAllRequest = store.getAll();

    getAllRequest.onsuccess = () => {
      const photos = getAllRequest.result;
      if (photos && photos.length === 4) {
        // store the captured photos and apply the default white frame
        capturedPhotos = photos.map(photo => photo.data);
        applyDefaultFrame("../assets/images/frames/white-frame.png");
      } else {
        console.log("Photos retrieved:", photos?.length || 0);
        document.body.innerHTML = "<p>Error: Could not retrieve 4 captured photos. Please go back and try again.</p>";
      }
    };

    getAllRequest.onerror = () => {
      console.error("Error retrieving photos from IndexedDB");
      document.body.innerHTML = "<p>Error retrieving photos. Please go back and try again.</p>";
    };
  };
}

// function to populate all available frame options 
function populateFrameOptions() {
  const frames = [
    { name: "Black", src: "../assets/images/frames/black-frame.png" },
    { name: "White", src: "../assets/images/frames/white-frame.png" },
    { name: "Brown", src: "../assets/images/frames/brown-frame.png" },
    { name: "Pink", src: "../assets/images/frames/pink-frame.png" },
    { name: "Blue", src: "../assets/images/frames/blue-frame.png" },
    { name: "Green", src: "../assets/images/frames/green-frame.png" },
    { name: "Valentines 💞", src: "../assets/images/frames/val-frame.png" },
    { name: "Summer 🌺", src: "../assets/images/frames/summer-frame.png" },
    { name: "Halloween 🕷", src: "../assets/images/frames/hal-frame.png" },
    { name: "Christmas ⛄", src: "../assets/images/frames/winter-frame.png" },
    { name: "Birthday 🎂", src: "../assets/images/frames/bday-frame.png" },
  ];

  // create buttons for each frame option
  frames.forEach((frame) => {
    const button = document.createElement("button");
    button.classList.add("frame-option-button");
    button.textContent = frame.name;
    button.onclick = () => {
      selectedFrameSrc = frame.src;
      highlightSelectedFrame(button);
      applyFrameToPreview(selectedFrameSrc);
    };
    frameOptionsDiv.appendChild(button);
  });
}

// function to populate all available filter options
function populateFilterOptions() {
  const filters = [
    { name: "None", value: "none" },
    { name: "Sepia", value: "sepia(1)" },
    { name: "Grayscale", value: "grayscale(1)" },
    { name: "Saturate", value: "saturate(2)" },
  ];

  const filterOptionsDiv = document.getElementById("filterOptions");

  // create buttons for each filter option
  filters.forEach((filter) => {
    const button = document.createElement("button");
    button.classList.add("filter-option-button");
    button.textContent = filter.name;
    button.onclick = () => {
      applyFilter(filter.value);
      highlightSelectedFilter(button);
    };
    filterOptionsDiv.appendChild(button);
  });
}

// function to apply the selected filter to the captured photos
function applyFilter(filterValue) {
  selectedFilter = filterValue;
  applyFrameToPreview(selectedFrameSrc);
}

// function to highlight the selected frame button
function highlightSelectedFrame(selectedButton) {
  const buttons = document.querySelectorAll(".frame-option-button");
  buttons.forEach((button) => button.classList.remove("selected"));
  selectedButton.classList.add("selected");
}

// function to highlight the selected filter button
function highlightSelectedFilter(selectedButton) {
  const buttons = document.querySelectorAll(".filter-option-button");
  buttons.forEach((button) => button.classList.remove("selected"));
  selectedButton.classList.add("selected");
}

// function to apply the default frame to the photostrip preview
function applyDefaultFrame(frameSrc) {
  selectedFrameSrc = frameSrc;
  applyFrameToPreview(frameSrc);
}

// function to apply the selected frame choice to the photostrip preview
function applyFrameToPreview(frameSrc) {
  if (!frameSrc) {
    alert("Please choose a frame first!");
    return;
  }

  const frameImg = new Image();
  frameImg.onload = () => {
    const frameWidth = frameImg.width;
    const frameHeight = frameImg.height;
    photoCanvas.width = frameWidth;
    photoCanvas.height = frameHeight;

    const numberOfPhotos = capturedPhotos.length;
    const photoWidth = 810;
    const photoHeight = 610;

    // to position the frame slots to the images 
    const yPositions = [
      (frameHeight / 4) * 0.104,
      (frameHeight / 4) * 0.989,
      (frameHeight / 4) * 1.875,
      (frameHeight / 4) * 2.7621,
    ];

    if (numberOfPhotos === 4) {
      // for flipping the canvas horizontally 
      ctx.translate(photoCanvas.width, 0);
      ctx.scale(-1, 1);

      // functions to draw each captured photo onto the canvas with the selected filter
      capturedPhotos.forEach((photoDataURL, index) => {
        const img = new Image();
        img.onload = () => {
          const yPosition = yPositions[index];
          const xPosition = (frameWidth - photoWidth) / 2;

          ctx.filter = selectedFilter;
          ctx.drawImage(img, xPosition, yPosition, photoWidth, photoHeight);
          ctx.filter = "none";

          if (index === numberOfPhotos - 1) {
            // drawing the frame over the photos 
            ctx.drawImage(frameImg, 0, 0, frameWidth, frameHeight);
            finalStripImg.src = photoCanvas.toDataURL("image/png");
          }
        };
        img.src = photoDataURL;
      });
    } else {
      alert("Error: Could not retrieve 4 captured photos.");
    }
  };
  frameImg.onerror = () => {
    console.error("Error loading frame:", frameSrc);
    alert("Could not load the selected frame.");
  };
  frameImg.src = frameSrc;
}

// function to download the final photostrip
function downloadPhotos() {
  const dataUrl = finalStripImg.src;
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = "snapify-photostrip.png";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// function to return back to shoot page
function retakePhotos() {
  window.location.href = "shoot.html";
}

// to initialise the preview page when the script is loaded
initializePreview();
