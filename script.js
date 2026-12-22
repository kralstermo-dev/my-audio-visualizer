const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const play = document.getElementById("playButton");
const seek = document.getElementById("timeInput");
const time = document.getElementById("time");
// const color = a => `hsl(${225 + a * 130}, 95%, ${48 - a * 4}%)`;

function resize() {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
}
resize();
window.onresize = resize;

let audioCtx;
let analyser;
let data;

file.onchange = () => {
    if (!file.files.length) return;

    audio.src = URL.createObjectURL(file.files[0]);
};

audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        const source = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();

        source.connect(analyser);
        analyser.connect(audioCtx.destination);

        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.75;

        data = new Uint8Array(analyser.frequencyBinCount);

        draw();
    }
    audioCtx.resume();
};

function bands(n) {
    return Array.from({ length: n }, (_, i) => {
        const start = Math.floor(2 * Math.pow(350, i / n));
        const end = Math.max(start + 1, Math.floor(2 * Math.pow(350, (i+1) / n)));
        let peak = 0;
        for (let j = start; j < end; j++) peak = Math.max(peak, data[j]);
        return peak / 255;
});
}

const particles = Array.from({ length: 700 }, (_, i) => ({
    angle: Math.random() * Math.PI * 2, 
    home: 0.15 + Math.random() * 0.75,
    r: 0.5,
    v: 0,
    band: i % 64
}));

function draw() {
    analyser.getByteFrequencyData(data);

    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over";

    const b = bands(64);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    for (const p of particles) {
        const a = b[p.band];
        p.v += a * a * a * 0.012;
        p.v += (p.home - p.r) * 0.02;
        p.v *= 0.9;
        p.r += p.v;
        if (!audio.paused) p.angle += 0.001 + a * 0.008;

        const reach = Math.min(p.r, 1);   // never past the edge
        const x = cx + Math.cos(p.angle) * reach * (cx - 8);
        const y = cy + Math.sin(p.angle) * reach * (cy - 8);
        const dot = 3 + a * 5;

        ctx.fillStyle = `hsl(${p.band / 64 * 360}, 90%, 42%)`;
        ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
    }

    requestAnimationFrame(draw);
}


play.onclick = () => {
    if (!audio.src) return file.click();
    audio.paused ? audio.play() : audio.pause();
};
audio.addEventListener("play", () => play.textContent = "Pause");
audio.addEventListener("pause", () => play.textContent = "Play");

audio.ontimeupdate = () => {
    seek.value = audio.currentTime / audio.duration * 100 || 0;
    const s = Math.floor(audio.currentTime);
    time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
seek.oninput = () => {
    if (audio.duration) audio.currentTime = seek.value / 100 * audio.duration;
};