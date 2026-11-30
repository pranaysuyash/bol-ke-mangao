import { parseCustomerDetails, readCustomerOrders, serializeCustomerOrders } from "./customer-orders.js";
import { toHindiSpeech } from "./speech-text.js";
import { readRestock, writeRestock } from "./restock-storage.js";
import { needsTranscriptReview, transcriptReviewMessage, createCaptureGuard } from "./voice-errors.js";
import { hasUnsavedWork, formatDraftForRecovery } from "./draft-safety.js";
import { withDraftLock } from "./draft-lock.js";
import {
	initialState,
	processCommand,
	acknowledgeReadback,
	settleReadback,
} from "./engine.js";
const $ = (id) => document.getElementById(id);
const keys = { customer: "bol-ke-mangao-customer-orders", legacy: "bol-ke-mangao-customer-draft" };
let restockSnapshot = null, restockStorageError = false, restockState = initialState();
try {
  const loaded = readRestock(localStorage);
  restockSnapshot = loaded.snapshot;
  restockState = loaded.state;
} catch { restockStorageError = true; }
let storedSnapshot = null, storedCustomers = [], storageError = false;
try {
  storedSnapshot = localStorage.getItem(keys.customer);
  storedCustomers = readCustomerOrders(storedSnapshot, localStorage.getItem(keys.legacy));
} catch { storageError = true; }
const makeCustomer = () => ({ uid: crypto.randomUUID(), state: initialState(null, "customer"), name: "", note: "" });
const customers = storedCustomers.map(order => ({...order, state: {...order.state}}));
if (!customers.length) customers.push(makeCustomer());
let currentCustomer = customers[0];
let mode = "restock";
const drafts = { restock: {state: restockState}, customer: currentCustomer };
let state = drafts.restock.state;
window.addEventListener('beforeunload', event => {
  if (recording || hasUnsavedWork(drafts.restock.state, customers)) {
    event.preventDefault();
    event.returnValue = '';
  }
});
let busy = false,
	recording = false,
	recorder = null,
	stream = null,
	aborted = false,
	recordingTimer = null,
	readbackTimer = null;
// Rejected, recognizable requests belong to the last turn only. Saved rows and
// outstanding clarifications always come from the active draft.
let requestedItems = [];

function packSize({pack, unit}) {
	return unit === "g" && pack === 1000 ? "1 kg" : `${pack} ${unit}`;
}

function itemLine(name, amount, detail = "") {
	const line = document.createElement("li");
	line.className = "item";
	const product = document.createElement("strong");
	product.textContent = name;
	const quantity = document.createElement("span");
	quantity.className = "quantity";
	quantity.textContent = amount;
	line.append(product, quantity);
	if (detail) {
		const note = document.createElement("small");
		note.textContent = detail;
		line.append(note);
	}
	return line;
}

function packetCount(n) {
	return `${n} ${n === 1 ? "packet" : "packets"}`;
}

function renderOrderItems(customer) {
	const {rows, pending} = state;
	const label = n => n === 1 ? "item" : "items";
	$("item-count").textContent = `${rows.length} draft ${label(rows.length)}`;
	$("pack-legend").hidden = !rows.length;
	$("items").replaceChildren(...rows.map(r => itemLine(r.name, `${r.quantity} × ${packSize(r)}`)));
	const list = $("request-list");
	const actions = $("request-actions");
	list.replaceChildren();
	actions.replaceChildren();
	if (pending?.kind === "choose-pack") {
		const {choices, quantity} = pending;
		list.append(itemLine(choices[0].name, packetCount(quantity), "Choose a pack size"));
		for (const choice of choices) {
			const button = document.createElement("button");
			button.type = "button";
			button.textContent = packSize(choice);
			button.disabled = busy || recording;
			button.addEventListener("click", () => handle(`${choice.pack} ${choice.unit}`));
			actions.append(button);
		}
	} else if (pending?.kind === "missing-quantity") {
		for (const r of pending.changes) list.append(itemLine(r.name, `${r.quantity} × ${packSize(r)}`));
		list.append(itemLine(pending.item.name, packSize(pending.item), "Quantity needed"));
	} else {
		for (const r of requestedItems) {
			list.append(itemLine(r.product, packetCount(r.quantity), r.supported ? "Pack size needed" : "Outside catalog · Pack size unknown"));
		}
	}
	const n = list.childElementCount;
	$("request-summary").hidden = !n;
	$("request-disposition").hidden = Boolean(pending);
	$("request-heading").textContent = pending ? `${n} ${label(n)} awaiting clarification` : `${n} requested ${label(n)}`;
	$("empty-items").hidden = Boolean(rows.length || n);
	$("empty-items").textContent = customer ? "Customer details can be saved without items." : "Speak or type to add your first item.";
}

function render() {
  drafts[mode].state = state;
  const customer = mode === "customer";
  $("mode-restock").setAttribute("aria-pressed", String(!customer));
  $("mode-customer").setAttribute("aria-pressed", String(customer));
  $("mode-restock").disabled = $("mode-customer").disabled = busy || recording;
  $("customer-fields").hidden = !customer;
  $("customer-orders").hidden = !customer;
  $("new-customer").disabled = busy || recording || storageError;
  const list = $("customer-list");
  list.replaceChildren();
  customers.forEach((order, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "customer-choice";
    button.disabled = busy || recording;
    button.setAttribute("aria-pressed", String(order === currentCustomer));
    button.textContent = `${order.name || `Customer ${index + 1}`} · ${order.state.saved ? "Saved" : "Not saved"}`;
    button.addEventListener("click", () => selectCustomer(order));
    list.append(button);
  });
  $("customer-storage-error").hidden = !storageError;
  $("restock-storage-error").hidden = customer || !restockStorageError;
  $("storage-coordination-warning").hidden = Boolean(navigator.locks?.request);
  $("recovery-text").value = formatDraftForRecovery({mode, state, name: currentCustomer.name, note: currentCustomer.note, heard: $("heard").textContent});

  $("supplier-card").hidden = customer;
  $("intro-copy").textContent = customer ? "Remember a customer request separately from the stock you need to buy." : "Running low? Speak while you’re at the counter. We’ll help you make a draft for Sharma ji.";
  $("order-label").textContent = customer ? "CUSTOMER ORDER" : "ORDER FOR";
  $("order-for").textContent = customer ? (drafts.customer.name || "Customer not named") : "Sharma ji";
  $("draft-note").textContent = customer ? "This draft stays on this device when saved. No message is sent to the customer." : "This list stays on this device when saved. No order is sent to Sharma ji.";
  $("example-text").textContent = customer ? "“Customer ka naam Anita” · “Note kal subah lena hai”" : "“Chai ke sau gram wale chaar packet aur paanch sau gram wale do packet likho.”";
	renderOrderItems(customer);
	$("save-state").textContent = state.pending ? "AWAITING CLARIFICATION" : state.saved ? "SAVED ON DEVICE" : "NOT SAVED";
	$("save").disabled = !!state.pending || busy || recording || (!customer && restockStorageError) || (customer && storageError);
	$("review-readback").hidden = !state.needsReadback || !!state.pending || busy || recording;
}
let speechRetries = 0, speechRetryTimer = null, checkingSpeech = false;
async function refreshSpeechProvider() {
  if (checkingSpeech) return;
  if (speechRetryTimer) clearTimeout(speechRetryTimer);
  checkingSpeech = true;
  $("retry-speech").disabled = true;
  let ready = false;
  try {
    const response = await fetch('/api/speech-config', {signal:AbortSignal.timeout(4000)});
    const {provider, cloud_fallback} = await response.json();
    ready = response.ok && (provider === 'openai' || provider === 'local');
    if (!ready) throw new Error('Speech service unavailable');
    $("mic").disabled = false;
    $("speech-provider").textContent = provider === 'openai' ? 'Voice recordings are sent to OpenAI for transcription.' : cloud_fallback ? 'Local recognition runs first. If it returns no words, the recording may be sent to OpenAI. Review the transcript before applying it.' : 'Local recognition is experimental and may mishear. Check the transcript or use Wispr Flow below.';
    $("retry-speech").hidden = true;
    speechRetries = 0;
  } catch {
    $("mic").disabled = true;
    $("speech-provider").textContent = 'Voice recognition is not ready. Retry or use the transcript field.';
    $("retry-speech").hidden = false;
  } finally {
    checkingSpeech = false;
    $("retry-speech").disabled = false;
  }
  if (!ready && speechRetries++ < 20) speechRetryTimer = setTimeout(refreshSpeechProvider, 2000);
}
$("retry-speech").addEventListener('click', () => { speechRetries = 0; refreshSpeechProvider(); });
refreshSpeechProvider();
function status(message) {
	$("status").textContent = message;
}
function reply(text, requiresReadback = false, speechText = text) {
	$("reply").textContent = text;
	if (!$("spoken-replies").checked) {
		$("voice-output").textContent = "Spoken replies off.";
		state = settleReadback(state, requiresReadback, false);
		status(requiresReadback ? "Review the draft on screen and confirm before saving." : "Ready when you are");
		render();
		return;
	}
	if (readbackTimer) clearTimeout(readbackTimer);
	if ("speechSynthesis" in window) speechSynthesis.cancel();
	busy = true;
	render();
	status("Playing reply…");
	let finished = false,
		fallbackStarted = false,
		objectUrl = null,
		playingAudio = null;
	const done = (played = false) => {
		if (finished) return;
		finished = true;
		if (readbackTimer) clearTimeout(readbackTimer);
		readbackTimer = null;
		if (playingAudio && !playingAudio.ended) playingAudio.pause();
		if (objectUrl) URL.revokeObjectURL(objectUrl);
		busy = false;
		state = settleReadback(state, requiresReadback, played);
		status(!played && requiresReadback ? "Audio did not finish. Review the draft on screen and confirm below before saving." : !played ? "Audio unavailable. Read the reply on screen." : "Ready when you are");
		render();
	};
	const fallback = () => {
		if (finished || fallbackStarted) return;
		fallbackStarted = true;
		$("voice-output").textContent = "Reply voice: browser fallback.";
		if (!("speechSynthesis" in window)) {
			$("voice-output").textContent = "Voice reply unavailable; read the reply on screen.";
			return done();
		}
		const utter = new SpeechSynthesisUtterance(toHindiSpeech(speechText) || speechText);
		utter.lang = "hi-IN";
		utter.rate = 0.9;
		utter.onend = () => done(true);
		utter.onerror = () => done(false);
		speechSynthesis.speak(utter);
	};
	readbackTimer = setTimeout(
		() => {
			if ("speechSynthesis" in window) speechSynthesis.cancel();
			done();
		},
		Math.max(12000, text.length * 220),
	);
	const spoken = toHindiSpeech(speechText);
	if (!spoken) {
		fallback();
		return;
	}
	fetch("/api/speak", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ text: spoken }),
		signal: AbortSignal.timeout(10000),
	})
		.then((response) => {
			if (!response.ok) throw new Error("Local voice unavailable");
			return response.blob();
		})
		.then((blob) => {
			if (finished) return;
			objectUrl = URL.createObjectURL(blob);
			const audio = new Audio(objectUrl);
			playingAudio = audio;
			audio.onended = () => done(true);
			audio.onerror = fallback;
			audio.play().then(() => { if (!finished) $("voice-output").textContent = "Reply voice: local Hindi voice."; }).catch(fallback);
		})
		.catch(fallback);
}

async function handle(text) {
	if (busy || recording) {
		status("Please wait until the current turn finishes.");
		return;
	}
	requestedItems = [];
	$("heard").textContent = text || "No speech captured";
  const details = parseCustomerDetails(text);
  if (mode === "restock" && details && !details.error) {
    switchMode("customer");
    $("transcript").value = text;
    $("heard").textContent = text;
    $("reply").textContent = "Customer details heard. Check the selected customer, then press Use transcript.";
    status("Review the transcript before applying it.");
    $("transcript").focus();
    return;
  }
  if (mode === "customer") {
    if (details) {
      if (state.pending) { reply("Pehle pack size batayein."); return; }
      if (details.error) { reply("Naam ya note alag batayein. Koi badlav nahi hua."); return; }
      drafts.customer[details.field] = details.value;
      $(details.field === "name" ? "customer-name" : "customer-note").value = details.value;
      state = { ...state, saved: false };
      render();
      reply(details.field === "name" ? "Naam likh liya. Screen par check karein." : "Note likh liya. Screen par check karein.");
      return;
    }
  }
	const result = processCommand(state, text, {hasCustomerDetails: mode === 'customer' && Boolean(currentCustomer.name.trim() || currentCustomer.note.trim())});
	state = result.state;
	requestedItems = result.requestedItems || [];
	if (result.save) {
      const savedState = state;
      state = {...state, saved:false};
      busy = true;
      render();
      try {
        const outcome = await withDraftLock(navigator.locks, () => {
        if (mode === "restock") {
			restockSnapshot = writeRestock(localStorage, restockSnapshot, state);
        } else {
          if (storageError || localStorage.getItem(keys.customer) !== storedSnapshot) throw new Error("Customer storage changed or is unavailable");
          const savedOrder = {...currentCustomer, state};
          const updated = storedCustomers.filter(order => order.uid !== currentCustomer.uid).concat(savedOrder);
          const serialized = serializeCustomerOrders(updated);
          localStorage.setItem(keys.customer, serialized);
          storedSnapshot = serialized;
          storedCustomers = readCustomerOrders(serialized, null);
        }
        });
        state = savedState;
        if (!outcome.coordinated) status('Saved, but this browser cannot coordinate multiple tabs. Use one tab to avoid conflicts.');
      } catch {
        state = { ...state, saved: false };
        if (mode === 'restock') restockStorageError = true;
		status(`Could not save. ${mode === 'restock' ? 'Restock' : 'Customer'} storage may have changed in another tab; reload after preserving unsaved work.`);
        $("reply").textContent = "Draft not saved. Check device storage or another open tab.";
        busy = false;
        render();
        return;
      }
      busy = false;
    }
	render();
	reply(result.reply, result.changed, toHindiSpeech(result.reply) ? result.reply : (result.speech || result.reply));
	if (result.changed || state.pending || requestedItems.length) {
		const summary = $("request-summary").hidden ? $("order-items") : $("request-summary");
		summary.scrollIntoView({block: "nearest"});
	}
}
function selectCustomer(order) {
  if (busy || recording) return;
  drafts.customer.state = state;
  requestedItems = [];
  currentCustomer = order;
  drafts.customer = order;
  state = order.state;
  $("customer-name").value = order.name;
  $("customer-note").value = order.note;
  $("transcript").value = "";
  $("heard").textContent = "Your words will appear here.";
  $("reply").textContent = "Customer ka item batayein. Review this draft before saving.";
  render();
}
$("new-customer").addEventListener("click", () => {
  if (busy || recording || storageError) return;
  const order = makeCustomer();
  customers.push(order);
  selectCustomer(order);
});
function switchMode(next) {
  if (busy || recording || next === mode) return;
  drafts[mode].state = state;
  requestedItems = [];
  mode = next;
  state = drafts[mode].state;
  $("customer-name").value = drafts.customer.name;
  $("customer-note").value = drafts.customer.note;
  $("transcript").value = "";
  $("heard").textContent = "Your words will appear here.";
  $("reply").textContent = mode === "customer" ? "Customer ka item batayein. Review this draft before saving." : "Bolkar apna pehla item batayein. Your draft will appear here.";
  status("Ready when you are");
  render();
}
$("mode-restock").addEventListener("click", () => switchMode("restock"));
$("mode-customer").addEventListener("click", () => switchMode("customer"));
for (const [id, field] of [["customer-name", "name"], ["customer-note", "note"]]) {
  $(id).addEventListener("input", (event) => {
    drafts.customer[field] = event.target.value;
    state = { ...state, saved: false };
    render();
  });
}
$("use").addEventListener("click", () => handle($("transcript").value));
$("save").addEventListener("click", () => handle("draft save karo"));
$("review-readback").addEventListener("click", () => {
  if (busy || recording || !state.needsReadback) return;
  state = acknowledgeReadback(state);
  status("Draft reviewed. You can save it on this device.");
  render();
});
const mic = $("mic");
let meterContext = null, meterFrame = null, starting = false;
const captureGuard = createCaptureGuard();
function stopTracks() {
  if (meterFrame !== null) cancelAnimationFrame(meterFrame);
  meterFrame = null;
  if (meterContext) { meterContext.close().catch(() => {}); meterContext = null; }
  $("mic-level").value = 0;
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = null;
}
function resetMic() {
  mic.classList.remove("listening");
  mic.setAttribute("aria-label", "Start recording");
  $("mic-label").textContent = "Start recording";
  $("mic-device").disabled = false;
}
function failVoice(message, focusId = "transcript") {
  captureGuard.invalidate();
  if (recordingTimer) clearTimeout(recordingTimer);
  recordingTimer = null;
  recording = false;
  starting = false;
  aborted = true;
  stopTracks();
  resetMic();
  $("status").classList.add("error");
  status(message);
  $(focusId).focus();
  render();
}
async function listMicrophones(attempt) {
  try {
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audioinput");
    if (!captureGuard.isCurrent(attempt)) return;
    const select = $("mic-device");
    const selected = select.value;
    select.replaceChildren(new Option("System default", ""));
    devices.forEach((device, i) => select.add(new Option(device.label || `Microphone ${i + 1}`, device.deviceId)));
    if ([...select.options].some(option => option.value === selected)) select.value = selected;
  } catch { /* Recording remains available if device listing is blocked. */ }
}
function startMeter(input) {
  try {
    meterContext = new AudioContext();
    const source = meterContext.createMediaStreamSource(input);
    const analyser = meterContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    function measure() {
      analyser.getByteTimeDomainData(samples);
      let energy = 0;
      for (const value of samples) energy += ((value - 128) / 128) ** 2;
      $("mic-level").value = Math.min(1, Math.sqrt(energy / samples.length) * 5);
      meterFrame = requestAnimationFrame(measure);
    }
    measure();
  } catch { $("mic-level-hint").textContent = "Input level unavailable in this browser."; }
}
async function startRecording() {
  if (recording || busy) return;
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    return failVoice("Microphone recording is unavailable in this browser. Use the transcript field below.");
  recording = true;
  starting = true;
  const attempt = captureGuard.begin();
  aborted = false;
  $("status").classList.remove("error");
  $("mic-device").disabled = true;
  $("mic-label").textContent = "Cancel microphone request";
  mic.setAttribute("aria-label", "Cancel microphone request");
  status("Starting microphone… allow access if asked.");
  render();
  try {
    const selected = $("mic-device").value;
    const captured = await navigator.mediaDevices.getUserMedia({audio: selected ? {deviceId: {exact: selected}} : true});
    if (!captureGuard.isCurrent(attempt)) { captured.getTracks().forEach(track => track.stop()); return; }
    stream = captured;
    await listMicrophones(attempt);
    if (!captureGuard.isCurrent(attempt)) { captured.getTracks().forEach(track => track.stop()); return; }
    const activeRecorder = new MediaRecorder(stream);
    recorder = activeRecorder;
    const chunks = [];
    let limitReached = false;
    activeRecorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    activeRecorder.onerror = () => { if (captureGuard.isCurrent(attempt)) failVoice("Recording failed. Please try again or use the transcript field."); };
    activeRecorder.onstop = async () => {
      if (!captureGuard.isCurrent(attempt)) return;
      clearTimeout(recordingTimer);
      recordingTimer = null;
      stopTracks();
      recording = false;
      resetMic();
      if (aborted) { render(); return; }
      const audio = new Blob(chunks, {type: activeRecorder.mimeType || "audio/webm"});
      if (!audio.size) return failVoice("No audio was recorded. Please try again.");
      busy = true;
      render();
      status("Transcribing your recording…");
      try {
        const response = await fetch("/api/transcribe", {method:"POST", headers:{"Content-Type":"application/octet-stream"}, body:audio, signal:AbortSignal.timeout(65000)});
        const result = await response.json();
        if (response.status === 422 && result.error?.startsWith("No clear sound detected")) {
          busy = false;
          return failVoice("No clear sound detected. Choose your physical microphone, then check that the input level moves as you speak. You can also use the transcript field.", "mic-device");
        }
        if (!response.ok || !result.text) throw new Error(result.error || "No speech was recognized.");
        busy = false;
        if (needsTranscriptReview(result, limitReached)) {
          $("heard").textContent = result.text;
          $("transcript").value = result.text;
          status(transcriptReviewMessage(result, limitReached));
          $("transcript").focus();
          render();
          return;
        }
        handle(result.text);
      } catch (error) {
        busy = false;
        failVoice(`${error.message || "Transcription failed."} Use the transcript field or try again.`);
      }
    };
    activeRecorder.start();
    starting = false;
    startMeter(stream);
    mic.classList.add("listening");
    mic.setAttribute("aria-label", "Stop recording");
    $("mic-label").textContent = "Stop recording";
    status("Listening… speak now, then tap Stop recording.");
    recordingTimer = setTimeout(() => {
      if (!captureGuard.isCurrent(attempt)) return;
      limitReached = true;
      if (activeRecorder.state === "recording") activeRecorder.stop();
    }, 29000);
  } catch (error) {
    if (!captureGuard.isCurrent(attempt)) return;
    failVoice(error.name === "NotAllowedError" ? "Microphone permission is blocked. Allow it in browser settings or use the transcript field." : error.name === "NotFoundError" || error.name === "OverconstrainedError" ? "The selected microphone is unavailable. Choose another microphone or use the transcript field." : "Could not start the microphone. Check your device or use the transcript field.");
  }
}
function stopRecording() {
  if (!recording) return;
  if (starting) { captureGuard.invalidate(); aborted = true; recording = false; starting = false; stopTracks(); resetMic(); status("Microphone request cancelled."); render(); return; }
  if (recorder?.state === "recording") { status("Processing…"); recorder.stop(); }
}
mic.addEventListener("click", () => { if (recording) stopRecording(); else startRecording(); });
render();
