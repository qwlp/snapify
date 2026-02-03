const video = document.getElementById("video");
const captureBtn = document.getElementById("capture-btn");
const timerInput = document.getElementById("timer");
const timerCountdownOverlay = document.getElementById(
  "timer-countdown-overlay"
);
const photoSlots = document.querySelectorAll(".photo-slot");
const uploadStatus = document.getElementById("uploadStatus");
let currentSlotIndex = 0;
const doneBtn = document.getElementById("done-btn");
const capturedPhotos = [];
let db;

// initialise IndexedDB
const request = indexedDB.open("SnapifyDB", 1);

request.onerror = (event) => {
  console.error("Database error:", event.target.error);
};

request.onupgradeneeded = (event) => {
  db = event.target.result;
  // create an object store for photos if it doesn't exist
  if (!db.objectStoreNames.contains("photos")) {
    db.createObjectStore("photos", { keyPath: "id" });
  }
};

request.onsuccess = (event) => {
  db = event.target.result;
};

navigator.mediaDevices.getUserMedia({ video: true }).then((stream) => {
  video.srcObject = stream;
});

captureBtn.addEventListener("click", () => {
  if (currentSlotIndex < photoSlots.length) {
    var timer = parseInt(timerInput.value);
    timerCountdownOverlay.textContent = timer;

    if (timer > 0) {
      captureBtn.disabled = true;
      timerCountdownOverlay.style.display = "flex";
      timerCountdownOverlay.classList.add("active");

      var countdown = setInterval(() => {
        timerCountdownOverlay.textContent = timer;

        if (timer <= 0) {
          clearInterval(countdown);

          setTimeout(() => {
            timerCountdownOverlay.style.display = "none";

            capturePhoto();
          }, 500);
        }
        timer--;
      }, 1000);
    } else {
      capturePhoto();
    }
  } else {
    doneBtn.style.display = "inline-block";
  }
});

function capturePhoto() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  const dataURL = canvas.toDataURL("image/png");

  const img = document.createElement("img");
  img.src = dataURL;
  img.style.width = "100%";
  img.style.height = "100%";
  img.style.transform = "scaleX(-1)";
  photoSlots[currentSlotIndex].appendChild(img);
  capturedPhotos.push(dataURL);

  currentSlotIndex++;

  if (currentSlotIndex === 4) {
    doneBtn.style.display = "inline-block";
  }
  captureBtn.disabled = false;
}

doneBtn.addEventListener("click", () => {
  const transaction = db.transaction(["photos"], "readwrite");
  const store = transaction.objectStore("photos");

  // Clear any existing photos
  store.clear().onsuccess = () => {
    // Store new photos
    capturedPhotos.forEach((photo, index) => {
      store.add({
        id: index,
        data: photo
      });
    });

    transaction.oncomplete = () => {
      window.location.href = "preview.html";
    };

    transaction.onerror = (event) => {
      console.error("Error storing photos:", event.target.error);
      alert("Error saving photos. Please try again.");
    };
  };
});

function triggerFileUpload() {
  document.getElementById("imageUpload").click();
}

document
  .getElementById("imageUpload")
  .addEventListener("change", function (e) {
    const files = Array.from(e.target.files);
    if (files.length !== 4) {
      alert("Please select exactly 4 images!");
      return;
    }

    uploadStatus.textContent = "Processing images...";
    capturedPhotos.length = 0;
    currentSlotIndex = 0;

    // to clear existing photos in slots
    photoSlots.forEach((slot) => {
      slot.innerHTML = "";
    });

    Promise.all(
      files.map((file) => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
              const canvas = document.createElement("canvas");
              const ctx = canvas.getContext("2d");

              const maxWidth = 810;
              const maxHeight = 610;
              let width = img.width;
              let height = img.height;

              if (width > maxWidth || height > maxHeight) {
                const ratio = Math.min(
                  maxWidth / width,
                  maxHeight / height
                );
                width *= ratio;
                height *= ratio;
              }

              canvas.width = width;
              canvas.height = height;
              ctx.drawImage(img, 0, 0, width, height);

              const dataURL = canvas.toDataURL("image/png");

              // Create and append preview image
              const previewImg = document.createElement("img");
              previewImg.src = dataURL;
              previewImg.style.width = "100%";
              previewImg.style.height = "100%";
              previewImg.style.transform = "scaleX(-1)";
              photoSlots[currentSlotIndex].appendChild(previewImg);
              currentSlotIndex++;

              resolve(dataURL);
            };
            img.onerror = reject;
            img.src = e.target.result;
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      })
    )
      .then((results) => {
        capturedPhotos.push(...results);
        uploadStatus.textContent = "\nImages uploaded successfully!";
        doneBtn.style.display = "block";
        video.style.display = "none"; // to hide the video block since we're using uploads
      })
      .catch((error) => {
        uploadStatus.textContent = "Error processing images.";
        console.error("Error processing images:", error);
      });
  });