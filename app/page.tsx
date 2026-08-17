"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { findNamedObjects, type PersonalMatch } from "./open-vocabulary";

type Word = { word: string; emoji: string; group: string };
type Detection = { class: string; score: number; bbox: [number, number, number, number] };
type ManualLabel = { id: string; word: string; bbox: [number, number, number, number] };

function fluentEmojiUrl(emoji: string) {
  const unicode = Array.from(emoji).map((character) => character.codePointAt(0)?.toString(16)).join("-");
  return `/fluent-3d/${unicode}.webp`;
}

function upgradedPictureUrl(word: string) {
  return `/word-images-v2/${word.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.webp`;
}

function WordPicture({ item }: { item: Word }) {
  const [source, setSource] = useState<"upgraded" | "fluent" | "emoji">("upgraded");
  return <span className={`visual visual-${item.group}`} aria-hidden="true">
    {source === "emoji"
      ? <span className="emoji-fallback">{item.emoji}</span>
      : <img
          className={`word-object ${source === "upgraded" ? "semi-realistic" : ""}`}
          src={source === "upgraded" ? upgradedPictureUrl(item.word) : fluentEmojiUrl(item.emoji)}
          alt=""
          loading="lazy"
          onError={() => setSource(source === "upgraded" ? "fluent" : "emoji")}
        />}
  </span>;
}

const vocabulary: Word[] = [
  ["slippers","🩴","clothes"],["sports vest","🎽","clothes"],["underwear","🩲","clothes"],["shorts","🩳","clothes"],["swimsuit","🩱","clothes"],["blouse","👚","clothes"],["overcoat","🧥","clothes"],["scarf","🧣","clothes"],["gloves","🧤","clothes"],["socks","🧦","clothes"],
  ["trainers","👟","clothes"],["hiking boot","🥾","clothes"],["flat shoe","🥿","clothes"],["high heel","👠","clothes"],["baseball cap","🧢","clothes"],["goggles","🥽","clothes"],["sunglasses","🕶️","clothes"],["handbag","👜","things"],["purse","👛","things"],["backpack","🎒","things"],
  ["luggage","🧳","things"],["umbrella","🌂","things"],["key","🔑","things"],["receipt","🧾","things"],["calendar","📆","things"],["clipboard","📋","things"],["paperclip","📎","things"],["pushpin","📌","things"],["safety pin","🧷","things"],["label","🏷️","things"],
  ["toolbox","🧰","things"],["screwdriver","🪛","things"],["hammer","🔨","things"],["wrench","🔧","things"],["clamp","🗜️","things"],["ladder","🪜","home"],["broom","🧹","home"],["bucket","🪣","home"],["sponge","🧽","home"],["laundry basket","🧺","home"],
  ["plunger","🪠","home"],["razor","🪒","home"],["toothbrush","🪥","home"],["mirror","🪞","home"],["shower","🚿","home"],["bathtub","🛁","home"],["toilet","🚽","home"],["window","🪟","home"],["door","🚪","home"],["sofa","🛋️","home"],
  ["chair","🪑","home"],["bed","🛏️","home"],["lamp","🪔","home"],["alarm clock","⏰","home"],["folding fan","🪭","home"],["ice cube","🧊","home"],["shopping trolley","🛒","home"],["wastebasket","🗑️","home"],["fire extinguisher","🧯","home"],["shopping bag","🛍️","home"],
  ["chopsticks","🥢","food"],["teapot","🫖","food"],["jar","🫙","food"],["takeaway box","🥡","food"],["dumpling","🥟","food"],["waffle","🧇","food"],["bagel","🥯","food"],["croissant","🥐","food"],["canned food","🥫","food"],["butter","🧈","food"],
  ["garlic","🧄","food"],["onion","🧅","food"],["bell pepper","🫑","food"],["cucumber","🥒","food"],["aubergine","🍆","food"],["broccoli","🥦","food"],["mushroom","🍄","food"],["beans","🫘","food"],["peanuts","🥜","food"],["chestnut","🌰","food"],
  ["blueberries","🫐","food"],["kiwi fruit","🥝","food"],["peach","🍑","food"],["pear","🍐","food"],["olive","🫒","food"],["avocado","🥑","food"],["sweetcorn","🌽","food"],["prawn","🦐","food"],["squid","🦑","food"],["oyster","🦪","food"],
  ["scooter","🛴","transport"],["tram","🚊","transport"],["underground","🚇","transport"],["ferry","⛴️","transport"],["cable car","🚠","transport"],["road","🛣️","places"],["pill","💊","things"],["post office","🏤","places"],["postbox","📮","places"],["petrol station","⛽","places"]
].map(([word, emoji, group]) => ({ word, emoji, group }));

function dailyWords() {
  const day = new Date().toISOString().slice(0, 10);
  let seed = [...day].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const shuffled = [...vocabulary];
  for (let i = shuffled.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor((seed / 233280) * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
  return shuffled.slice(0, 50);
}
type VoiceProfile = "warm" | "calm";
type VoiceSpeed = "slow" | "natural";

function useSpeechPlayer(profile: VoiceProfile, speed: VoiceSpeed) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakingWord, setSpeakingWord] = useState("");
  const playId = useRef(0);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const refreshVoices = () => setVoices(window.speechSynthesis.getVoices());
    refreshVoices();
    window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", refreshVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = useCallback((word: string) => {
    if (!("speechSynthesis" in window)) return;
    const currentPlay = ++playId.current;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    const locale = profile === "warm" ? "en-US" : "en-GB";
    const preferredNames = profile === "warm"
      ? ["Samantha", "Ava", "Evan", "Aaron", "Google US English", "Microsoft Aria"]
      : ["Daniel", "Serena", "Arthur", "Oliver", "Google UK English", "Microsoft Sonia"];
    const englishVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
    const localeVoices = englishVoices.filter((voice) => voice.lang.toLowerCase().startsWith(locale.toLowerCase()));
    utterance.voice = preferredNames
      .map((name) => englishVoices.find((voice) => voice.name.toLowerCase().includes(name.toLowerCase())))
      .find(Boolean) || localeVoices[0] || englishVoices[0] || null;
    utterance.lang = locale;
    utterance.rate = speed === "slow" ? .68 : (profile === "warm" ? .9 : .86);
    utterance.pitch = 1;
    utterance.volume = 1;
    utterance.onstart = () => { if (playId.current === currentPlay) setSpeakingWord(word); };
    utterance.onend = utterance.onerror = () => { if (playId.current === currentPlay) setSpeakingWord(""); };
    // Some browsers need one frame after cancel() before accepting the next utterance.
    window.setTimeout(() => {
      if (playId.current === currentPlay) window.speechSynthesis.speak(utterance);
    }, 40);
  }, [profile, speed, voices]);

  const stop = useCallback(() => {
    playId.current += 1;
    window.speechSynthesis?.cancel();
    setSpeakingWord("");
  }, []);

  return { speak, stop, speakingWord, supported: typeof window === "undefined" || "speechSynthesis" in window };
}

export default function Home() {
  const [module, setModule] = useState<"daily" | "photo">("daily");
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfile>("warm");
  const [voiceSpeed, setVoiceSpeed] = useState<VoiceSpeed>("natural");
  const [learned, setLearned] = useState<string[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [manualLabels, setManualLabels] = useState<ManualLabel[]>([]);
  const [personalMatches, setPersonalMatches] = useState<PersonalMatch[]>([]);
  const [personalWords, setPersonalWords] = useState<string[]>([]);
  const [addMode, setAddMode] = useState(false);
  const [draftBox, setDraftBox] = useState<[number, number, number, number] | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [draftWord, setDraftWord] = useState("");
  const [status, setStatus] = useState("");
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { speak, stop, speakingWord, supported: speechSupported } = useSpeechPlayer(voiceProfile, voiceSpeed);
  const words = useMemo(() => dailyWords(), []);
  useEffect(() => {
    const saved = localStorage.getItem(`learned-${new Date().toISOString().slice(0,10)}`);
    const savedWords = localStorage.getItem("personal-picture-words");
    // Restore device-local progress after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setLearned(JSON.parse(saved));
    if (savedWords) setPersonalWords(JSON.parse(savedWords));
  }, []);
  const markLearned = (word: string) => { const next = learned.includes(word) ? learned.filter((item) => item !== word) : [...learned, word]; setLearned(next); localStorage.setItem(`learned-${new Date().toISOString().slice(0,10)}`, JSON.stringify(next)); };
  const upload = (file?: File) => { if (!file) return; if (photo) URL.revokeObjectURL(photo); setPhoto(URL.createObjectURL(file)); setDetections([]); setManualLabels([]); setPersonalMatches([]); setDraftBox(null); setAddMode(false); setStatus("Photo ready — scan it or teach it a new object"); };
  const drawPhoto = (items: Detection[] = detections, notes: ManualLabel[] = manualLabels, matches: PersonalMatch[] = personalMatches) => {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    if (!image || !canvas || !image.naturalWidth) return;
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(image, 0, 0);
    const scale = Math.max(1, image.naturalWidth / 900);
    items.forEach((item) => {
      const [x, y, width, height] = item.bbox;
      const lineWidth = Math.max(4, 6 * scale);
      const fontSize = Math.max(17, 22 * scale);
      context.strokeStyle = "#d97fa6";
      context.lineWidth = lineWidth;
      context.strokeRect(x, y, width, height);
      context.font = `800 ${fontSize}px Arial`;
      const label = `${item.class}  ${Math.round(item.score * 100)}%`;
      const textWidth = context.measureText(label).width;
      const labelHeight = fontSize + 14 * scale;
      const labelY = Math.max(0, y - labelHeight);
      context.fillStyle = "#d97fa6";
      context.fillRect(x, labelY, textWidth + 20 * scale, labelHeight);
      context.fillStyle = "#ffffff";
      context.textBaseline = "middle";
      context.fillText(label, x + 10 * scale, labelY + labelHeight / 2);
    });
    matches.forEach((match) => {
      const [x, y, width, height] = match.bbox;
      const fontSize = Math.max(17, 22 * scale);
      context.strokeStyle = "#9b6a88";
      context.lineWidth = Math.max(4, 6 * scale);
      context.setLineDash([12 * scale, 8 * scale]);
      context.strokeRect(x, y, width, height);
      context.setLineDash([]);
      context.font = `800 ${fontSize}px Arial`;
      const label = `${match.class}  personal suggestion`;
      const labelWidth = context.measureText(label).width + 20 * scale;
      const labelHeight = fontSize + 14 * scale;
      context.fillStyle = "#9b6a88";
      context.fillRect(x, Math.max(0, y - labelHeight), labelWidth, labelHeight);
      context.fillStyle = "white";
      context.fillText(label, x + 10 * scale, Math.max(labelHeight / 2, y - labelHeight / 2));
    });
    notes.forEach((note) => {
      const fontSize = Math.max(18, 23 * scale);
      context.font = `800 ${fontSize}px Arial`;
      const textWidth = context.measureText(note.word).width;
      const pillHeight = fontSize + 16 * scale;
      const [x, y, width, height] = note.bbox;
      context.strokeStyle = "#49343f";
      context.lineWidth = Math.max(4, 5 * scale);
      context.strokeRect(x, y, width, height);
      context.beginPath();
      context.fillStyle = "#49343f";
      context.arc(x, y, 8 * scale, 0, Math.PI * 2);
      context.fill();
      context.fillRect(x + 8 * scale, Math.max(0, y - pillHeight), textWidth + 24 * scale, pillHeight);
      context.fillStyle = "#ffffff";
      context.textBaseline = "middle";
      context.fillText(note.word, x + 19 * scale, Math.max(pillHeight / 2, y - pillHeight / 2));
    });
  };
  const canvasPoint = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * canvasRef.current.width, y: ((event.clientY - rect.top) / rect.height) * canvasRef.current.height };
  };
  const startBox = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!addMode || !canvasRef.current) return;
    setDragStart(canvasPoint(event));
    setDraftBox(null);
    setDraftWord("");
  };
  const finishBox = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!addMode || !dragStart) return;
    const end = canvasPoint(event);
    const box: [number, number, number, number] = [Math.min(dragStart.x, end.x), Math.min(dragStart.y, end.y), Math.abs(end.x - dragStart.x), Math.abs(end.y - dragStart.y)];
    setDragStart(null);
    if (box[2] < 24 || box[3] < 24) { setStatus("Drag a larger box around the whole object"); return; }
    setDraftBox(box);
    drawPhoto();
    const context = canvasRef.current?.getContext("2d");
    if (context) { context.strokeStyle = "#49343f"; context.lineWidth = 5; context.setLineDash([12, 8]); context.strokeRect(...box); context.setLineDash([]); }
  };
  const saveManualWord = () => {
    const word = draftWord.trim().toLowerCase();
    if (!word || !draftBox || !imageRef.current) return;
    const id = `${Date.now()}`;
    const nextLabels = [...manualLabels, { id, word, bbox: draftBox }];
    const nextWords = personalWords.includes(word) ? personalWords : [...personalWords, word].sort();
    setManualLabels(nextLabels);
    setPersonalWords(nextWords);
    localStorage.setItem("personal-picture-words", JSON.stringify(nextWords));
    setDraftBox(null);
    setDraftWord("");
    setAddMode(false);
    drawPhoto(detections, nextLabels, personalMatches);
    setStatus(`${word} added — future smart scans will actively search for it`);
    speak(word);
  };
  const removeManualWord = (id: string) => {
    const next = manualLabels.filter((item) => item.id !== id);
    setManualLabels(next);
    drawPhoto(detections, next, personalMatches);
  };
  const scan = async () => {
    if (!imageRef.current) return;
    setStatus("Loading visual recognition…");
    try {
      const cocoSsd = await import("@tensorflow-models/coco-ssd");
      await import("@tensorflow/tfjs");
      setStatus("Looking for objects…");
      const model = await cocoSsd.load({ base: "lite_mobilenet_v2", modelUrl: "/models/ssd-lite/model.json" });
      const common = await model.detect(imageRef.current, 20, .32);
      const rankedCommon = common.sort((left, right) => right.score - left.score);
      const immediate = rankedCommon.slice(0, 3);
      setDetections(immediate as Detection[]);
      setPersonalMatches([]);
      drawPhoto(immediate as Detection[], manualLabels, []);
      setStatus(immediate.length ? `${immediate.length} common object${immediate.length === 1 ? "" : "s"} ready` : "No common object found");
      if (photo && personalWords.length) {
        const currentPhoto = photo;
        setStatus(`${immediate.length} common ready · learned-word search loading in background…`);
        void findNamedObjects(currentPhoto, personalWords).then((remembered) => {
          const personal = remembered.slice(0, 1);
          const found = rankedCommon.slice(0, personal.length ? 2 : 3);
          setDetections(found as Detection[]);
          setPersonalMatches(personal);
          drawPhoto(found as Detection[], manualLabels, personal);
          setStatus(`${found.length} common · ${personal.length} learned-word result${personal.length === 1 ? "" : "s"}`);
        }).catch((error) => {
          console.warn("Learned-word search unavailable:", error);
          setStatus(`${immediate.length} common object${immediate.length === 1 ? "" : "s"} ready · learned-word search unavailable`);
        });
      }
    } catch (error) {
      console.error("Photo recognition failed:", error);
      setStatus("Recognition could not start. Reload the page and try again.");
    }
  };

  return <main>
    <header><a className="brand" href="#"><span>PE</span>Picture English</a><div className="today">TODAY · {new Date().toLocaleDateString("en-US", { month:"short", day:"numeric" })}</div></header>
    <section className="hero" aria-label="Picture English introduction">
      <div className="hero-glow hero-glow-one" aria-hidden="true"/>
      <div className="hero-glow hero-glow-two" aria-hidden="true"/>
      <div
        className="hero-message"
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width - .5;
          const y = (event.clientY - rect.top) / rect.height - .5;
          const distance = Math.min(1, Math.hypot(x, y) / .71);
          const strength = 1 - distance;
          const animated = event.currentTarget.querySelector<HTMLElement>(".hero-animated");
          animated?.style.setProperty("--hero-scale", `${1 + strength * .075}`);
          animated?.style.setProperty("--hero-lift", `${strength * 42}px`);
          animated?.style.setProperty("--hero-tilt-x", `${-y * 5}deg`);
          animated?.style.setProperty("--hero-tilt-y", `${x * 6}deg`);
        }}
        onMouseLeave={(event) => {
          const animated = event.currentTarget.querySelector<HTMLElement>(".hero-animated");
          animated?.style.setProperty("--hero-scale", "1");
          animated?.style.setProperty("--hero-lift", "0px");
          animated?.style.setProperty("--hero-tilt-x", "0deg");
          animated?.style.setProperty("--hero-tilt-y", "0deg");
        }}
      >
        <div className="hero-animated">
          <p className="eyebrow hero-kicker"><span>✦</span> YOUR VISUAL ENGLISH BOARD <span>✦</span></p>
          <h1><span className="hero-line">See the world.</span><em className="hero-line hero-line-accent">Name it in English.</em></h1>
          <p className="hero-copy">Build a direct connection between what you see and the English word <span>— no translation in between.</span></p>
          <small className="hero-hint">Move closer — watch the words lift <i>↗</i></small>
        </div>
      </div>
    </section>
    <nav className="modules" aria-label="Learning modules">
      <button className={module === "daily" ? "active" : ""} onClick={() => setModule("daily")}><span className="module-number">01</span><span><b>Daily 50 · Everyday</b><small>Useful words that often slip your mind</small></span><i>→</i></button>
      <button className={module === "photo" ? "active" : ""} onClick={() => setModule("photo")}><span className="module-number">02</span><span><b>My Photos</b><small>Upload a photo, discover its English</small></span><i>→</i></button>
    </nav>
    <section className="sound-studio" aria-label="Pronunciation settings">
      <div className="sound-heading"><span className={`sound-orb ${speakingWord ? "playing" : ""}`}>{speakingWord ? "◼" : "♪"}</span><span><small>PRONUNCIATION STUDIO</small><b>{speakingWord ? `Playing “${speakingWord}”` : "Tap any picture to hear it"}</b></span></div>
      <div className="sound-control"><span>ACCENT</span><div><button className={voiceProfile === "warm" ? "active" : ""} onClick={() => setVoiceProfile("warm")}>US · warm</button><button className={voiceProfile === "calm" ? "active" : ""} onClick={() => setVoiceProfile("calm")}>UK · clear</button></div></div>
      <div className="sound-control"><span>SPEED</span><div><button className={voiceSpeed === "slow" ? "active" : ""} onClick={() => setVoiceSpeed("slow")}>Slow · 0.7×</button><button className={voiceSpeed === "natural" ? "active" : ""} onClick={() => setVoiceSpeed("natural")}>Natural</button></div></div>
      {speakingWord ? <button className="stop-sound" onClick={stop}>Stop</button> : <button className="preview-sound" onClick={() => speak("See it, say it, remember it")}>▶ Test voice</button>}
      {!speechSupported && <p className="sound-warning">Voice playback is unavailable in this browser.</p>}
    </section>

    {module === "daily" ? <section className="content" key="daily-module">
      <div className="section-title"><div><p className="eyebrow">MODULE 01 · EVERYDAY RECALL</p><h2>Your daily fifty</h2><p className="level-note">Concrete things from life abroad — one clear object, one natural English word.</p></div><div className="progress"><b>{learned.length}</b><span>/ 50 known</span><div><i style={{width:`${learned.length*2}%`}}/></div></div></div>
      <div className="word-grid">{words.map((item, index) => <article key={item.word} className={`${learned.includes(item.word) ? "learned" : ""} group-${item.group}`}>
        <button className={`picture ${speakingWord === item.word ? "speaking" : ""}`} onClick={() => speak(item.word)} aria-label={`Hear ${item.word}`} aria-pressed={speakingWord === item.word}><span className="count">{String(index+1).padStart(2,"0")}</span><WordPicture item={item}/><span className="hear"><i>{speakingWord === item.word ? "◼" : "▶"}</i> {speakingWord === item.word ? "playing" : "listen"}</span></button>
        <div className="word-meta"><span><small>{item.group}</small><h3>{item.word}</h3></span><button className="check" onClick={() => markLearned(item.word)} aria-label={`Mark ${item.word} known`}>{learned.includes(item.word) ? "✓" : "+"}</button></div>
      </article>)}</div>
    </section> : <section className="content photo-module" key="photo-module">
      <div className="section-title"><div><p className="eyebrow">MODULE 02</p><h2>English in your photos</h2></div><p className="privacy">◉ Processed in your browser</p></div>
      {!photo ? <label className="dropzone"><input type="file" accept="image/*" onChange={(event) => upload(event.target.files?.[0])}/><span className="upload-icon">＋</span><h3>Choose a photo</h3><p>Use a clear everyday photo with objects you want to learn.</p><b>Upload photo</b></label> : <>
        <div className="photo-actions"><label>Change photo<input type="file" accept="image/*" onChange={(event) => upload(event.target.files?.[0])}/></label><button onClick={scan}>◎ Smart scan</button><button className={addMode ? "adding" : ""} onClick={() => { setAddMode(!addMode); setDraftBox(null); }}>＋ Teach an object</button><span>{addMode ? "Drag a box around the whole object" : status}</span></div>
        <div className="photo-stage"><img ref={imageRef} className="model-image" src={photo} alt="Your uploaded scene" onLoad={() => drawPhoto([], [], [])}/><canvas ref={canvasRef} className={addMode ? "adding" : ""} aria-label="English object labels on your photo" onMouseDown={startBox} onMouseUp={finishBox}/></div>
        {draftBox && <div className="manual-entry"><div><b>What is inside the box?</b><small>I will actively search for this word next time.</small></div><input autoFocus list="word-suggestions" value={draftWord} onChange={(event) => setDraftWord(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") saveManualWord(); }} placeholder="e.g. cat tree"/><datalist id="word-suggestions">{[...new Set([...personalWords, ...vocabulary.map(item => item.word)])].map(word => <option key={word} value={word}/>)}</datalist><button onClick={saveManualWord} disabled={!draftWord.trim()}>Remember this word</button><button className="cancel" onClick={() => { setDraftBox(null); drawPhoto(); }}>Cancel</button></div>}
        {(detections.length > 0 || manualLabels.length > 0 || personalMatches.length > 0) && <div className="found-words"><p className="eyebrow">WORDS IN THIS PHOTO</p>{[...new Set(detections.map(item => item.class))].map(word => <button key={word} onClick={() => speak(word)}>♪ {word}</button>)}{personalMatches.map(item => <button className="personal-suggestion" key={`personal-${item.class}`} onClick={() => speak(item.class)}>◆ {item.class}?</button>)}{manualLabels.map(item => <span className="manual-chip" key={item.id}><button onClick={() => speak(item.word)}>★ {item.word}</button><button onClick={() => removeManualWord(item.id)} aria-label={`Remove ${item.word}`}>×</button></span>)}</div>}
      </>}
      <div className="recognition-note"><b>Common objects + words you teach</b><p>Smart scan shows at most three useful labels. When you teach “cat tree,” future scans explicitly search new photos for a cat tree using an open-vocabulary model. Green dashed boxes are learned-word suggestions and may still need your confirmation.</p></div>
    </section>}
    <footer><b>Picture English</b><span>Look · Listen · Learn</span></footer>
  </main>;
}
