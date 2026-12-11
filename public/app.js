import { applyCustomerDetails, clearCustomerStorage, parseCustomerDetails, readCustomerOrders, readCustomerStorage, removeCustomerOrder, replaceCustomerOrder, restoreCustomerOrder, serializeCustomerOrders } from "./customer-orders.js";
import { languageMark, toHindiSpeech } from "./speech-text.js";
import { clearRestock, readRestock, writeRestock } from "./restock-storage.js";
import { needsTranscriptReview, transcriptReviewMessage, createCaptureGuard, playbackStatus, chooseRecognitionEngine, recognitionStatus, engineStatusChange, voiceErrorMessage } from "./voice-errors.js";
import { hasUnsavedWork, formatDraftForRecovery } from "./draft-safety.js";
import { withDraftLock } from "./draft-lock.js";
import { createUid } from "./ids.js";
import {
	initialState,
	openingReply,
	processCommand,
	acknowledgeReadback,
	removeRow,
	setRowQuantity,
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
  const loaded = readCustomerStorage(localStorage, keys);
  storedSnapshot = loaded.snapshot;
  storedCustomers = loaded.records;
} catch { storageError = true; }
const makeCustomer = () => ({ uid: createUid(), state: initialState(null, "customer"), name: "", note: "" });
const customers = storedCustomers.map(order => ({...order, state: {...order.state}}));
if (!customers.length) customers.push(makeCustomer());
let currentCustomer = customers[0];
let mode = "restock";
const drafts = { restock: {state: restockState}, customer: currentCustomer };
let state = drafts.restock.state;
// Undo holds one removed order in memory for ten seconds. It never survives a
// reload, so a deletion is final once the page closes.
let undoEntry = null, deleteAllArmed = false, copyTimer = null;
window.addEventListener('beforeunload', event => {
  if (recording || hasUnsavedWork(drafts.restock.state, customers)) {
    event.preventDefault();
    event.returnValue = '';
  }
});
const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;
// `service` is the local (or OpenAI) service behind /api/transcribe. `browser` is
// this browser's own recogniser, used when the service does not answer. The value
// stays null until the first check decides, so that check always speaks once.
let recognitionEngine = null;
let busy = false,
	recording = false,
	recorder = null,
	browserRecognition = null,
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

function itemLine(name, amount, detail = "", {onRemove = null, onQuantity = null} = {}) {
	const line = document.createElement("li");
	line.className = "item";
	const product = document.createElement("strong");
	product.textContent = name;
	line.append(product);
	if (onQuantity) {
		// The pack size stays text, so only the packet count can be edited into
		// an invalid row. The label carries the product name for a reader.
		const input = document.createElement("input");
		input.type = "number";
		input.min = "1";
		input.max = "999";
		input.step = "1";
		input.inputMode = "numeric";
		input.className = "row-quantity";
		input.value = String(onQuantity.value);
		input.setAttribute("aria-label", `Quantity of ${name} in packets`);
		input.disabled = busy || recording;
		input.addEventListener("change", () => onQuantity.change(Number(input.value)));
		line.append(input);
	}
	const quantity = document.createElement("span");
	quantity.className = "quantity";
	quantity.textContent = amount;
	line.append(quantity);
	if (detail) {
		const note = document.createElement("small");
		note.textContent = detail;
		line.append(note);
	}
	if (onRemove) {
		const remove = document.createElement("button");
		remove.type = "button";
		remove.className = "row-remove";
		remove.textContent = "Remove";
		remove.setAttribute("aria-label", `Remove ${name} from the draft`);
		remove.disabled = busy || recording;
		remove.addEventListener("click", onRemove);
		line.append(remove);
	}
	return line;
}

// A misheard quantity is fixed on screen, without another spoken turn.
function removeDraftRow(id) {
	if (busy || recording) return;
	const next = removeRow(state, id);
	if (next === state) return;
	state = next;
	render();
	status("Item removed from the draft. Nothing was sent.");
	setText("reply", "Item removed from the draft. Nothing was sent.");
}

// An invalid entry leaves the draft unchanged and the render restores the value
// that was on screen, so a typo cannot save a bad quantity.
function setDraftRowQuantity(id, quantity) {
	if (busy || recording) return;
	const next = setRowQuantity(state, id, quantity);
	if (next === state) { render(); return; }
	state = next;
	render();
	status("Quantity changed. Nothing was sent.");
	setText("reply", "Quantity changed on screen. Save the draft again.");
}

function packetCount(n) {
	return `${n} ${n === 1 ? "packet" : "packets"}`;
}

function renderOrderItems(customer) {
	const {rows, pending} = state;
	const label = n => n === 1 ? "item" : "items";
	$("item-count").textContent = `${rows.length} draft ${label(rows.length)}`;
	$("pack-legend").hidden = !rows.length;
	$("items").replaceChildren(
		...rows.map((r) =>
			itemLine(r.name, `× ${packSize(r)}`, "", {
				onRemove: () => removeDraftRow(r.id),
				onQuantity: { value: r.quantity, change: (quantity) => setDraftRowQuantity(r.id, quantity) },
			}),
		),
	);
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
  $("delete-customer").disabled = busy || recording || storageError;
  $("delete-all").disabled = busy || recording;
  $("undo-delete").disabled = busy || recording;
  $("delete-all").setAttribute("aria-expanded", String(deleteAllArmed));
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
  $("storage-reset").hidden = !(storageError || restockStorageError);
  // One block owns every data-reset action, and it appears only when a reset can
  // act: in customer mode, or on a storage error that needs the escape path.
  $("saved-data").hidden = !(customer || storageError || restockStorageError);
  // In restock mode the escape button is the only reset, so one confirm path is
  // reachable, not two. The full delete stays with the customer order list.
  $("delete-all").hidden = !customer;
  $("storage-coordination-warning").hidden = Boolean(navigator.locks?.request);
  $("recovery-text").value = formatDraftForRecovery({mode, state, name: currentCustomer.name, note: currentCustomer.note, heard: $("heard").textContent});

  $("supplier-card").hidden = customer;
  $("intro-copy").textContent = customer ? "Remember a customer request separately from the stock you need to buy." : "Running low? Speak while you’re at the counter. We’ll help you make a draft for Sharma ji.";
  $("order-label").textContent = customer ? "CUSTOMER ORDER" : "ORDER FOR";
  $("order-for").textContent = customer ? (drafts.customer.name || "Customer not named") : "Sharma ji";
  // One state lane: the badge speaks about storage, the customer chips speak
  // about the list, and this one sentence carries the trust word `Draft only`.
  $("draft-note").textContent = customer ? "Draft only. This draft stays on this device when saved. No message is sent to the customer." : "Draft only. This list stays on this device when saved. No order is sent to Sharma ji.";
  $("example-text").textContent = customer ? "“Customer ka naam Anita” · “Note kal subah lena hai”" : "“Chai ke sau gram wale chaar packet aur paanch sau gram wale do packet likho.”";
	renderOrderItems(customer);
	// The badge is the storage scope only. A pending question is not a storage
	// state; the request summary and the reply already carry it.
	$("save-state").textContent = state.saved ? "SAVED ON DEVICE" : "NOT SAVED";
	$("save").disabled = !!state.pending || busy || recording || (!customer && restockStorageError) || (customer && storageError);
	$("review-readback").hidden = !state.needsReadback || !!state.pending || busy || recording;
}
let speechRetries = 0, speechRetryTimer = null, checkingSpeech = false;
// The card has one visible state line (#status). Provider facts are reference
// text inside the help disclosure, so they are not announced and cannot compete
// with the state. They still change only when the text changes, because the
// retry loop would otherwise rewrite the same paragraph four times.
function setProviderMessage(text) {
	const element = $("speech-provider");
	if (element.textContent !== text) setText("speech-provider", text);
}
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
    // Only a recovery writes the state line, so a late retry cannot overwrite
    // what the user is doing right now.
    recognitionEngine = chooseRecognitionEngine({serviceReady: true, hasBrowserRecognition: Boolean(SpeechRecognitionApi)});
    const recovering = $("mic").disabled;
    $("mic").disabled = recognitionEngine === "none";
    if (recovering) status(recognitionStatus(recognitionEngine));
    setProviderMessage(provider === 'openai' ? 'Recordings are sent to OpenAI for transcription.' : cloud_fallback ? 'Local recognition runs first. If it returns no words, the recording may be sent to OpenAI.' : 'Recordings stay on this machine. Local recognition is experimental and may mishear.');
    $("retry-speech").hidden = true;
    speechRetries = 0;
  } catch {
    // The record control stays usable when this browser can hear instead. The
    // microphone is disabled only when no engine is left.
    const previous = recognitionEngine;
    recognitionEngine = chooseRecognitionEngine({serviceReady: false, hasBrowserRecognition: Boolean(SpeechRecognitionApi)});
    $("mic").disabled = recognitionEngine === "none";
    // Three quiet retries follow a failed check. Only a real change of engine
    // may write the state line, so a late retry cannot overwrite the reply.
    const line = engineStatusChange(previous, recognitionEngine);
    if (line) status(line);
    setProviderMessage(recognitionEngine === "browser" ? 'The local service did not answer. This browser will send the recording to its own speech service.' : 'No speech service answered. Nothing was recorded or sent.');
    $("retry-speech").hidden = false;
  } finally {
    checkingSpeech = false;
    $("retry-speech").disabled = false;
  }
  // Three quiet retries cover a slow container start. After that the manual
  // button is the recovery path, so the page does not poll forever.
  if (!ready && speechRetries++ < 3) speechRetryTimer = setTimeout(refreshSpeechProvider, 2000);
}
$("retry-speech").addEventListener('click', () => { speechRetries = 0; refreshSpeechProvider(); });
refreshSpeechProvider();
// Runtime text can be Devanagari, Roman Hindi or English. The static page marks
// only its own strings, so every element that receives runtime text gets the
// same rule: Devanagari is Hindi, text that the Hindi voice can speak is Roman
// Hindi, and anything else keeps the English document language.
function setText(id, text) {
	const element = $(id);
	element.textContent = String(text ?? "");
	const lang = languageMark(text);
	if (lang) element.setAttribute("lang", lang);
	else element.removeAttribute("lang");
}

function status(message) {
	setText("status", message);
}
function reply(text, requiresReadback = false, speechText = text) {
	setText("reply", text);
	if (!$("spoken-replies").checked) {
		state = settleReadback(state, requiresReadback, false);
		status(requiresReadback ? "Spoken replies are off. Review the draft on screen and confirm before saving." : "Spoken replies are off. Read the reply on screen.");
		render();
		return;
	}
	if (readbackTimer) clearTimeout(readbackTimer);
	if ("speechSynthesis" in window) speechSynthesis.cancel();
	busy = true;
	render();
	status("Playing reply…");
	let finished = false,
		usedFallback = false,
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
		status(playbackStatus({ played, requiresReadback, usedFallback }));
		render();
	};
	const fallback = () => {
		if (finished || fallbackStarted) return;
		fallbackStarted = true;
		usedFallback = true;
		if (!("speechSynthesis" in window)) return done();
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
			audio.play().catch(fallback);
		})
		.catch(fallback);
}

async function handle(text) {
	if (busy || recording) {
		status("Please wait until the current turn finishes.");
		return;
	}
	requestedItems = [];
	setText("heard", text || "No speech captured");
  const details = parseCustomerDetails(text);
  if (mode === "restock" && details && !details.error) {
    switchMode("customer");
    $("transcript").value = text;
    setText("heard", text);
    setText("reply", "Customer details heard. Check the selected customer, then press Use transcript.");
    status("Review the transcript before applying it.");
    focusTranscript();
    return;
  }
  if (mode === "customer") {
    if (details) {
      if (state.pending) { reply("Pehle pack size batayein."); return; }
      if (details.error) { reply("Naam ya note alag batayein. Koi badlav nahi hua."); return; }
      const updated = applyCustomerDetails(currentCustomer, details);
      customers.splice(0, customers.length, ...replaceCustomerOrder(customers, updated));
      currentCustomer = updated;
      drafts.customer = updated;
      state = updated.state;
      $(details.field === "name" ? "customer-name" : "customer-note").value = details.value;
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
          writeCustomers(storedCustomers.filter(order => order.uid !== currentCustomer.uid).concat({...currentCustomer, state}));
        }
        });
        state = savedState;
        if (!outcome.coordinated) status('Saved, but this browser cannot coordinate multiple tabs. Use one tab to avoid conflicts.');
      } catch {
        state = { ...state, saved: false };
        if (mode === 'restock') restockStorageError = true;
		status(`Could not save. ${mode === 'restock' ? 'Restock' : 'Customer'} storage may have changed in another tab; reload after preserving unsaved work.`);
        setText("reply", "Draft not saved. Check device storage or another open tab.");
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
// One write path for save, delete, undo and delete-all. The caller holds the
// draft lock, so the freshness check and the write cannot interleave with a
// current tab.
function writeCustomers(next) {
  if (storageError || localStorage.getItem(keys.customer) !== storedSnapshot) throw new Error("Customer storage changed or is unavailable");
  const serialized = serializeCustomerOrders(next);
  localStorage.setItem(keys.customer, serialized);
  storedSnapshot = serialized;
  storedCustomers = readCustomerOrders(serialized, null);
}

function customerLabel(order) {
  return order.name.trim() || "Untitled customer order";
}

function refreshCustomerSheet() {
  drafts.customer = currentCustomer;
  state = currentCustomer.state;
  requestedItems = [];
  $("customer-name").value = currentCustomer.name;
  $("customer-note").value = currentCustomer.note;
  $("transcript").value = "";
  setText("heard", "Your words will appear here.");
}

function clearUndo() {
  if (undoEntry?.timer) clearTimeout(undoEntry.timer);
  undoEntry = null;
  $("undo-row").hidden = true;
}

function offerUndo(record, saved) {
  clearUndo();
  undoEntry = {record, saved, timer: setTimeout(clearUndo, 10000)};
  $("undo-text").textContent = `${customerLabel(record)} deleted from this device.`;
  $("undo-row").hidden = false;
}

async function deleteCustomerOrder() {
  if (busy || recording || storageError || mode !== "customer") return;
  const record = currentCustomer;
  const saved = storedCustomers.some(order => order.uid === record.uid);
  const next = removeCustomerOrder(customers, record.uid);
  busy = true;
  render();
  try {
    // Only records that were already on the device may be written here. An
    // empty or unsaved draft in memory is not a saved order.
    if (saved) await withDraftLock(navigator.locks, () => writeCustomers(removeCustomerOrder(storedCustomers, record.uid)));
    customers.splice(0, customers.length, ...next);
    if (!customers.length) customers.push(makeCustomer());
    currentCustomer = customers[0];
    refreshCustomerSheet();
    offerUndo(record, saved);
    setText("reply", saved ? "Order deleted from this device. Nothing was sent." : "Unsaved order removed. It was never saved.");
    status(saved ? "Order deleted. Undo stays available for 10 seconds." : "Unsaved order removed.");
  } catch {
    setText("reply", "Order not deleted. Check storage or another open tab.");
    status("Could not delete. Storage may have changed in another tab; reload after preserving unsaved work.");
  } finally {
    busy = false;
    render();
  }
}

async function undoCustomerDeletion() {
  const entry = undoEntry;
  if (!entry || busy || recording) return;
  clearUndo();
  const record = entry.record;
  // Drop the empty replacement draft that deletion created when it was the only
  // order, so undo returns the screen to the state before the delete.
  const blankOnly = customers.length === 1 && !customers[0].name && !customers[0].note &&
    !customers[0].state.rows.length && !customers[0].state.saved;
  const next = restoreCustomerOrder(blankOnly ? [] : customers, record);
  busy = true;
  render();
  try {
    if (entry.saved) await withDraftLock(navigator.locks, () => writeCustomers(restoreCustomerOrder(storedCustomers, record)));
    customers.splice(0, customers.length, ...next);
    currentCustomer = record;
    refreshCustomerSheet();
    setText("reply", "Order restored on this device.");
    status("Order restored. Nothing was sent.");
  } catch {
    setText("reply", "Order not restored. Check storage or another open tab.");
    status("Could not restore the order.");
  } finally {
    busy = false;
    render();
  }
}

// A storage error leaves the user with no next step. This button opens the one
// destructive path that already exists; it does not add a second one.
function openStorageReset() {
  if (busy || recording) return;
  if (mode !== "customer") switchMode("customer");
  armDeleteAll(true);
  $("delete-all").scrollIntoView({block: "nearest"});
}

function armDeleteAll(armed) {
  deleteAllArmed = armed;
  $("delete-all-confirm").hidden = !armed;
  $("delete-all").setAttribute("aria-expanded", String(armed));
  if (armed) $("delete-all-yes").focus();
  else $("delete-all").focus();
}

async function deleteAllSavedData() {
  if (busy || recording) return;
  busy = true;
  render();
  try {
    await withDraftLock(navigator.locks, () => {
      clearCustomerStorage(localStorage, keys);
      clearRestock(localStorage);
    });
    storedSnapshot = null;
    storedCustomers = [];
    storageError = false;
    restockSnapshot = null;
    restockStorageError = false;
    restockState = initialState();
    drafts.restock = {state: restockState};
    clearUndo();
    armDeleteAll(false);
    customers.splice(0, customers.length);
    customers.push(makeCustomer());
    currentCustomer = customers[0];
    if (mode === "restock") state = restockState;
    else refreshCustomerSheet();
    setText("reply", "Saved data deleted from this device. Nothing was sent.");
    status("Saved customer orders and the restock draft are gone.");
  } catch {
    status("Could not delete saved data. Check storage or another open tab.");
  } finally {
    busy = false;
    render();
  }
}

// The recovery text is the escape hatch for unsaved work, so it must be
// copyable when the user is already in a conflict. The clipboard API needs a
// secure origin; a select-and-copy fallback covers a plain-HTTP LAN address.
async function copyRecoveryText() {
  const field = $("recovery-text");
  const button = $("copy-recovery");
  const text = field.value;
  let copied = false;
  if (text) {
    try {
      if (navigator.clipboard?.writeText) {
        // A clipboard write can wait on a permission prompt with no answer.
        // A bounded wait keeps the button from doing nothing at all.
        copied = await Promise.race([
          navigator.clipboard.writeText(text).then(() => true, () => false),
          new Promise((resolve) => setTimeout(() => resolve(false), 800)),
        ]);
      }
    } catch { copied = false; }
    if (!copied) {
      field.focus();
      field.select();
      try { copied = document.execCommand?.("copy") === true; } catch { copied = false; }
    }
  }
  if (copied) {
    button.textContent = "Copied";
    setText("copy-recovery-status", "Draft text copied.");
  } else {
    field.focus();
    field.select();
    setText("copy-recovery-status", "Copy is not available here. The text is selected; copy it by hand.");
  }
  if (copyTimer) clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    button.textContent = "Copy draft text";
    setText("copy-recovery-status", "");
  }, 3000);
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
  setText("heard", "Your words will appear here.");
  setText("reply", "Customer ka item batayein. Review this draft before saving.");
  render();
}
$("new-customer").addEventListener("click", () => {
  if (busy || recording || storageError) return;
  const order = makeCustomer();
  customers.push(order);
  selectCustomer(order);
});
$("delete-customer").addEventListener("click", deleteCustomerOrder);
$("storage-reset").addEventListener("click", openStorageReset);
$("copy-recovery").addEventListener("click", copyRecoveryText);
$("undo-delete").addEventListener("click", undoCustomerDeletion);
$("delete-all").addEventListener("click", () => armDeleteAll(!deleteAllArmed));
$("delete-all-no").addEventListener("click", () => armDeleteAll(false));
$("delete-all-yes").addEventListener("click", deleteAllSavedData);
$("delete-all-confirm").addEventListener("keydown", event => {
  if (event.key === "Escape") { event.preventDefault(); armDeleteAll(false); return; }
  if (event.key !== "Tab") return;
  // The confirmation is modal for the keyboard, so Tab stays on its buttons.
  const buttons = [...$("delete-all-confirm").querySelectorAll("button:not(:disabled)")];
  if (!buttons.length) return;
  const first = buttons[0], last = buttons.at(-1);
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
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
  setText("heard", "Your words will appear here.");
  setText("reply", openingReply(state, mode));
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
// The transcript field sits in the help disclosure now. Any path that sends the
// user there opens the disclosure first, so focus lands on a visible field.
function focusTranscript() {
  $("voice-help").open = true;
  $("transcript").focus();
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
  if (focusId === "transcript") focusTranscript();
  else $(focusId).focus();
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
  if (recognitionEngine === "browser") return startBrowserRecording();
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
          setText("heard", result.text);
          $("transcript").value = result.text;
          status(transcriptReviewMessage(result, limitReached));
          focusTranscript();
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
  if (browserRecognition) { status("Processing…"); browserRecognition.stop(); return; }
  if (recorder?.state === "recording") { status("Processing…"); recorder.stop(); }
}
// The browser's own recogniser. It cannot return a file, so the result goes to
// the transcript field for review; it never changes the draft by itself.
function startBrowserRecording() {
  if (!SpeechRecognitionApi)
    return failVoice("This browser cannot listen. Use the transcript field below.");
  const attempt = captureGuard.begin();
  recording = true;
  starting = false;
  aborted = false;
  const active = new SpeechRecognitionApi();
  browserRecognition = active;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    if (recordingTimer) clearTimeout(recordingTimer);
    recordingTimer = null;
    if (browserRecognition === active) browserRecognition = null;
    recording = false;
    starting = false;
    resetMic();
  };
  active.lang = "hi-IN";
  active.continuous = false;
  active.interimResults = false;
  active.maxAlternatives = 1;
  $("status").classList.remove("error");
  active.onresult = (event) => {
    if (!captureGuard.isCurrent(attempt)) return;
    const text = String(event.results?.[0]?.[0]?.transcript || "").trim();
    finish();
    if (!text) {
      render();
      return failVoice("No words were heard. Tap Start recording and speak again, or use the transcript field.");
    }
    setText("heard", text);
    $("transcript").value = text;
    status(transcriptReviewMessage({provider: "browser"}, false));
    focusTranscript();
    render();
  };
  active.onerror = (event) => {
    if (!captureGuard.isCurrent(attempt)) return;
    finish();
    if (event?.error === "aborted") {
      status("Listening stopped. Tap Start recording to try again.");
      render();
      return;
    }
    failVoice(voiceErrorMessage(event?.error));
  };
  active.onend = () => {
    if (!captureGuard.isCurrent(attempt) || finished) return;
    finish();
    failVoice("No words were heard. Tap Start recording and speak again, or use the transcript field.");
  };
  try {
    active.start();
  } catch {
    finish();
    return failVoice("This browser could not start listening. Use the transcript field below.");
  }
  mic.classList.add("listening");
  mic.setAttribute("aria-label", "Stop recording");
  $("mic-label").textContent = "Stop recording";
  status("Listening… speak now, then tap Stop recording.");
  render();
  recordingTimer = setTimeout(() => {
    if (!captureGuard.isCurrent(attempt)) return;
    active.stop();
  }, 29000);
}
mic.addEventListener("click", () => { if (recording) stopRecording(); else startRecording(); });
// The markup carries the empty-draft reply, but a saved draft loads before this
// line. Set the opening reply from the state so the text and the list agree.
setText("reply", openingReply(state, mode));
render();
