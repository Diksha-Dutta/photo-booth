import { useState, useRef, useEffect } from "react";
import Webcam from "react-webcam";
 import domtoimage from 'dom-to-image-more';
import axios from "axios";


const clickSound = new Audio("/sounds/click.mp3");
const shutterSound = new Audio("/sounds/shutter.mp3");

const filterOptions = [
  { name: "Black & White", class: "filter-bw" },
  { name: "Sepia", class: "filter-sepia" },
  { name: "Noir", class: "filter-noir" },
  { name: "Cool", class: "filter-cool" },
  { name: "Fade", class: "filter-fade" },
];

const WelcomePage = ({ onStart }) => (
  <div className="w-full max-w-5xl min-h-[700px] bg-gradient-to-br from-purple-400 via-pink-300 to-blue-200 flex flex-col items-center justify-center text-center p-4 rounded-lg">
    <h1 className="text-5xl md:text-6xl font-extrabold text-white drop-shadow-lg mb-6">
      Welcome to Retro PhotoBooth
    </h1>
    <p className="text-xl md:text-2xl text-white mb-8">
      Capture your memories and decorate them like real Polaroids!
    </p>
    <button
      onClick={() => { clickSound.play(); onStart(); }}
      className="px-8 py-4 bg-white text-purple-600 font-bold rounded-full shadow-lg hover:scale-105 transition-transform duration-300"
    >
      Start Capturing Memories
    </button>
    <p className="mt-12 text-white/80 text-sm">
      Your memories, your style. Let’s make them timeless.
    </p>
  </div>
);

const PhotoBooth = ({ onExit }) => {
  const webcamRef = useRef(null);
  const shutterRef = useRef(null);
  const stripRef = useRef(null);

  const [photos, setPhotos] = useState([]);
  const [tempPhoto, setTempPhoto] = useState(null);
  const [isPreview, setIsPreview] = useState(false);
  const [email, setEmail] = useState("");
  const [filter, setFilter] = useState("filter-bw");
  const [caption, setCaption] = useState("");
  const [countdown, setCountdown] = useState(null);
  const [reviewMode, setReviewMode] = useState(false);
  const [editIndex, setEditIndex] = useState(null);
  const [autoCapture, setAutoCapture] = useState(false);
 
  const [draggingIndex, setDraggingIndex] = useState(null);
const [dragOverIndex, setDragOverIndex] = useState(null);
const [cameraAllowed, setCameraAllowed] = useState(true);
  const maxPhotos = 2;


  const animateShutter = () => {
    if (!shutterRef.current) return;
    shutterRef.current.classList.add("active");
    setTimeout(() => shutterRef.current.classList.remove("active"), 300);
  };


  const startCountdown = (onComplete) => {
    let count = 3;
    setCountdown(count);
    const interval = setInterval(() => {
      count--;
      setCountdown(count > 0 ? count : null);
      if (count <= 0) {
        clearInterval(interval);
        shutterSound.play().catch(() => {});
        animateShutter();
        flashScreen();
        onComplete();
      }
    }, 1000);
  };

  const flashScreen = () => {
    const flash = document.createElement("div");
    flash.style.position = "fixed";
    flash.style.top = 0;
    flash.style.left = 0;
    flash.style.width = "100%";
    flash.style.height = "100%";
    flash.style.background = "white";
    flash.style.opacity = 0.7;
    flash.style.zIndex = 9999;
    document.body.appendChild(flash);
    setTimeout(() => document.body.removeChild(flash), 150);
  };

  const capture = (isAuto = false) => {
    if (!webcamRef.current || !webcamRef.current.video) {
      return alert("Webcam not ready. Please allow camera access.");
    }
    if (photos.length >= maxPhotos) return;
    if (!isAuto) clickSound.play();

    startCountdown(async () => {
      const filteredImage = await captureFilteredPhoto();
      if (autoCapture || isAuto) {
        const newPhotos = [...photos, { image: filteredImage, caption: "" }];
        setPhotos(newPhotos);
        if (newPhotos.length >= maxPhotos) setReviewMode(true);
      } else {
        setTempPhoto(filteredImage);
        setIsPreview(true);
      }
    });
  };

  const captureFilteredPhoto = async () => {
    if (!webcamRef.current) return null;
    const video = webcamRef.current.video;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");

    switch (filter) {
      case "filter-bw": ctx.filter = "grayscale(100%)"; break;
      case "filter-sepia": ctx.filter = "sepia(100%)"; break;
      case "filter-noir": ctx.filter = "contrast(150%) brightness(70%)"; break;
      case "filter-cool": ctx.filter = "hue-rotate(180deg) saturate(120%)"; break;
      case "filter-fade": ctx.filter = "opacity(0.7) contrast(90%)"; break;
      default: ctx.filter = "none";
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  };

const acceptPhoto = () => {
  if (editIndex !== null) {
    const updatedPhotos = [...photos];
    updatedPhotos[editIndex] = { image: tempPhoto, caption };
    setPhotos(updatedPhotos);
    setEditIndex(null);
    setReviewMode(true); 
  } else {
    const newPhotos = [...photos, { image: tempPhoto, caption }];
    setPhotos(newPhotos);
    if (newPhotos.length >= maxPhotos) setReviewMode(true);
  }
  setTempPhoto(null);
  setIsPreview(false);
  setCaption("");
};


  const editPhoto = (index) => {
    const p = photos[index];
    setTempPhoto(p.image);
    setCaption(p.caption);
    setEditIndex(index);
    setReviewMode(false);
    setIsPreview(true);
  };

 
  useEffect(() => {
    if (autoCapture) {
      const interval = setInterval(() => {
        if (photos.length < maxPhotos) capture(true);
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [autoCapture, photos]);


 


const downloadStrip = async (direction = "column") => {
  if (!stripRef.current) return;

  try {
   
    const clone = stripRef.current.cloneNode(true);
    clone.style.flexDirection = direction;
    clone.style.position = "absolute";
    clone.style.left = "-9999px"; 
    document.body.appendChild(clone);

    const blob = await domtoimage.toBlob(clone, {
      bgcolor: "#ffffff",
      filter: (node) => node.offsetParent !== null,
      width: clone.scrollWidth,
      height: clone.scrollHeight,
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download =
      direction === "row"
        ? "retro_photobooth_horizontal_strip.png"
        : "retro_photobooth_vertical_strip.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    document.body.removeChild(clone); 
  } catch (err) {
    console.error("Error generating photo strip:", err);
    alert("Failed to generate photo strip. Try again!");
  }
};


const sendEmail = async () => {
  if (!email) return alert("Please enter an email!");
  try {
    const blob = await domtoimage.toBlob(stripRef.current, { bgcolor: "#ffffff" });
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64data = reader.result;
      await axios.post("/api/send-email", { to: email, image: base64data });
      alert("Email sent!");
    };
    reader.readAsDataURL(blob);
  } catch (err) {
    console.error(err);
    alert("Failed to send email.");
  }
};


  if (reviewMode) {
    return (
      <div className="w-full h-screen flex flex-col items-center justify-start bg-gray-200 p-8 overflow-y-auto">
        <h2 className="text-3xl font-bold mb-6">Your Retro Photo Strip</h2>

        <div
          ref={stripRef}
          className="flex flex-col justify-start gap-6 p-4 rounded-xl shadow-inner max-w-md"
          style={{  boxShadow: "inset 12px 0 black, inset -12px 0 black", background: "#fff" }}
        >
       {photos.map((p, i) => {
  const tilt = (Math.random() - 0.5) * 10;
  return (
    <div
      key={i}
      draggable
      onDragStart={() => setDraggingIndex(i)}
      onDragOver={(e) => { e.preventDefault(); setDragOverIndex(i); }}
      onDrop={() => {
        const updatedPhotos = [...photos];
        const draggedPhoto = updatedPhotos[draggingIndex];
        updatedPhotos.splice(draggingIndex, 1); 
        updatedPhotos.splice(dragOverIndex, 0, draggedPhoto); 
        setPhotos(updatedPhotos);
        setDraggingIndex(null);
        setDragOverIndex(null);
      }}
      className="bg-white p-2 rounded-xl shadow-lg relative cursor-move hover:scale-105 transition-transform"
      style={{ width: "100%", height: "200px", transform: `rotate(${tilt}deg)` }}
    >
      <img src={p.image} className="w-full h-full rounded shadow-md object-cover" />
      {p.caption && (
        <p className="absolute bottom-1 w-full text-center text-sm font-bold">{p.caption}</p>
      )}
      <button
        onClick={() => editPhoto(i)}
        className="absolute top-1 right-1 bg-yellow-400 px-1 rounded text-xs font-bold"
      >
        Edit
      </button>
    </div>
  );
})}

        </div>

        <div className="flex flex-wrap gap-4 mt-6 items-center justify-center">
          <button onClick={() => downloadStrip("column")} className="px-6 py-2 bg-green-500 text-white rounded-lg shadow-lg">
            Download Vertical Strip
          </button>
          <button onClick={() => downloadStrip("row")} className="px-6 py-2 bg-blue-500 text-white rounded-lg shadow-lg">
            Download Horizontal Strip
          </button>

          <div className="flex gap-2">
            <input
              type="email"
              placeholder="Enter email..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border rounded-lg px-2 py-1"
            />
            <button onClick={sendEmail} className="px-4 py-1 bg-indigo-500 text-white rounded-lg shadow-lg">
              Send
            </button>
          </div>

          <button onClick={() => { setReviewMode(false); setPhotos([]); }} className="px-6 py-2 bg-red-500 text-white rounded-lg shadow-lg">
            Start Over
          </button>
        </div>
      </div>
    );
  }


  return (
    <div className="w-full h-screen flex items-center justify-center bg-gray-100">
      <div className="flex w-full max-w-5xl bg-white rounded-2xl shadow-lg overflow-hidden">

        <div className="flex-1 flex flex-col items-center gap-4 p-4 relative">
          {!isPreview && photos.length < maxPhotos && (
            <div className="relative">
              <Webcam
              key={cameraAllowed}
                ref={webcamRef}
                screenshotFormat="image/png"
                className={`rounded-lg shadow-md ${filter}`}
                videoConstraints={{ facingMode: "user", width: 1280, height: 720 }}
                 onUserMediaError={(err) => {
    console.error("Webcam error:", err);
    setCameraAllowed(false); 
  }}
  onUserMedia={() => {
    console.log("Webcam ready!");
    setCameraAllowed(true); 
  }}
                mirrored
              />
              {!cameraAllowed && (
  <div className="flex flex-col items-center justify-center p-4 bg-red-100 rounded-lg mt-4">
    <p className="text-red-700 font-bold mb-2">
      Camera access is blocked! Please enable it to take photos.
    </p>
    <button
      onClick={() => {
        setCameraAllowed(null);
        setTimeout(() => setCameraAllowed(false), 50);
      }}
      className="px-4 py-2 bg-red-500 text-white rounded-lg"
    >
      Retry
    </button>
    <p className="text-sm mt-2 text-gray-700">
      Make sure your browser has permission to use the camera and refresh the page if needed.
    </p>
  </div>
)}

              <div ref={shutterRef} className="shutter"></div>
              {countdown && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg">
                  <span className="text-6xl font-bold text-white">{countdown}</span>
                </div>
              )}
            </div>
          )}

          {isPreview && tempPhoto && (
            <div className="flex flex-col items-center gap-2">
              <div className="relative">
                <img src={tempPhoto} alt="preview" className={`w-60 rounded-lg shadow-lg ${filter}`} />
                {caption && (
                  <p className="absolute bottom-2 w-full text-center text-white font-bold drop-shadow-lg">{caption}</p>
                )}
              </div>

              <input
                type="text"
                placeholder="Add a caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="border rounded px-2 py-1 w-48 text-center"
              />

              <div className="flex gap-2">
                <button onClick={acceptPhoto} className="px-3 py-1 bg-green-500 text-white rounded-lg">Accept</button>
                <button onClick={() => { setIsPreview(false); setTempPhoto(null); setCaption(""); }} className="px-3 py-1 bg-red-500 text-white rounded-lg">Retake</button>
              </div>
            </div>
          )}

          <p className="mt-2 font-semibold">Photo {photos.length + (isPreview ? 1 : 0)} of {maxPhotos}</p>
        </div>

        <div className="w-80 bg-gray-50 border-l p-4 flex flex-col items-center gap-4">
          <div className="flex flex-col gap-2 w-full">
            <h3 className="font-semibold text-center">Select Filter</h3>
            <div className="flex flex-wrap justify-center gap-2">
              {filterOptions.map((f, i) => (
                <button key={i} onClick={() => setFilter(f.class)} className={`px-2 py-1 rounded border ${filter === f.class ? "border-blue-500 bg-blue-100" : "border-gray-300"}`}>
                  {f.name}
                </button>
              ))}
            </div>
          </div>

          {!isPreview && photos.length < maxPhotos && (
            <button disabled={countdown !== null} onClick={() => capture(false)} className="px-4 py-2 bg-blue-500 text-white rounded-lg">
              Take Photo
            </button>
          )}

          <div className="flex items-center gap-2 mt-2">
            <input type="checkbox" checked={autoCapture} onChange={() => setAutoCapture(!autoCapture)} />
            <span className="text-sm">Auto Capture (Candid)</span>
          </div>

          <div className="flex flex-col gap-2 w-full mt-4 max-h-64 overflow-y-auto">
            {photos.map((p, i) => <img key={i} src={p.image} className="w-full h-50 object-cover rounded border" />)}
            {isPreview && tempPhoto && !autoCapture && <img src={tempPhoto} className="w-full h-16 object-cover rounded border" />}
          </div>
        </div>
      </div>
    </div>
  );
};

const PhotoBoothApp = () => {
  const [started, setStarted] = useState(false);
  return started ? <PhotoBooth onExit={() => setStarted(false)} /> : <WelcomePage onStart={() => setStarted(true)} />;
};

export default PhotoBoothApp;
