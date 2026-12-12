import { applyCustomerDetails, applySavedDraftImport, clearCustomerStorage, parseCustomerDetails, parseSavedDraftExport, readCustomerOrders, readCustomerStorage, removeCustomerOrder, replaceCustomerOrder, restoreCustomerOrder, serializeCustomerOrders } from "./customer-orders.js";
import { editCustomerField, savedCopy, seedCopies, storageRefreshPlan } from "./copy-sync.js";
import { languageMark, toHindiSpeech } from "./speech-text.js";
import { clearRestock, readRestock, restockKey, writeRestock } from "./restock-storage.js";
import { needsTranscriptReview, transcriptReviewMessage, createCaptureGuard, createFallbackCounter, playbackStatus, chooseRecognitionEngine, recognitionStatus, engineStatusChange, voiceErrorMessage, voiceNavigation, voiceCustomerSelect } from "./voice-errors.js";
import { hasUnsavedWork, formatDraftForRecovery } from "./draft-safety.js";
import { withDraftLock } from "./draft-lock.js";
import { createUid } from "./ids.js";
import { createDeviceCopies } from "./device-copy.js";
import { loadCatalog, persistCatalog } from "./catalog-storage.js";
import { spokenCatalogWords } from "./catalog.js";
import { recordObservation, readObservations, clearObservations } from "./observations.js";
import {
	initialState,
	openingReply,
	structuredRows,
	promoteNotedRow,
	processCommand,
	acknowledgeReadback,
	removeRow,
	rowKey,
	setRowQuantity,
	settleReadback,
	recordMatches,
} from "./engine.js";
const $ = (id) => document.getElementById(id);
const keys = { customer: "bol-ke-mangao-customer-orders", legacy: "bol-ke-mangao-customer-draft" };
// Runtime-added catalog items must load BEFORE any draft read validates
// rows against the catalog, or saved drafts using added SKUs fail startup
// validation on every reload (review blocker, round 6).
loadCatalog(localStorage);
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
// The rows this tab last read from or wrote to storage, one entry per record.
// This is a storage fact, not draft data, so it stays out of the draft state and
// travels into the engine as an argument.
const deviceCopies = seedCopies(createDeviceCopies(), {
  restockSaved: restockSnapshot !== null,
  restockState,
  customers: storedCustomers,
});
const copyKey = () => mode === "restock" ? "restock" : currentCustomer.uid;
const deviceCopy = () => deviceCopies.read(copyKey());
const currentDetails = () => mode === "customer" ? {name: currentCustomer.name, note: currentCustomer.note} : null;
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
	readbackTimer = null,
	// A reply plays for as long as the voice takes. `speaking` shows the one
	// stop control; `stopSpeaking` is the finish path of the reply on screen.
	speaking = false,
	stopSpeaking = null;
// Rejected, recognizable requests belong to the last turn only. Saved rows and
// outstanding clarifications always come from the active draft.
let requestedItems = [];
// One-tap cloud retry (product-gaps batch): the last microphone recording
// is retained ONLY so a parse-rejected local transcript can be re-heard
// by the budgeted cloud fallback on an explicit tap. Cleared on use.
let cloudFallbackAvailable = false;
let lastMicAudio = null;
let lastMicTranscript = null;
function clearMicRetry() {
  lastMicAudio = null;
  lastMicTranscript = null;
  $("retry-cloud").hidden = true;
}

function packSize({pack, unit}) {
	return unit === "g" && pack === 1000 ? "1 kg" : `${pack} ${unit}`;
}

function itemLine(name, amount, detail = "", {onRemove = null, onQuantity = null, onAdd = null} = {}) {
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
	if (onAdd) {
		const add = document.createElement("button");
		add.type = "button";
		add.className = "row-remove";
		add.textContent = "Add to catalog";
		add.setAttribute("aria-label", `Add ${name} to the catalog`);
		add.disabled = busy || recording;
		add.addEventListener("click", onAdd);
		line.append(add);
	}
	return line;
}

// A misheard quantity is fixed on screen, without another spoken turn.
// Screen twin of the voice add offer (T30): same pending the engine sets,
// same pack question next. Nothing is added until a pack size is spoken.
function startCatalogAdd(name, quantity) {
	if (busy || recording) return;
	if (state.pending?.kind?.startsWith("catalog-add")) return;
	state = {...state, pending: {kind: "catalog-add", name, quantity}};
	render();
	reply(`${name} catalog mein nahi hai. Add kar dun?`);
}

function removeDraftRow(id, key) {
	if (busy || recording) return;
	const next = removeRow(state, id, key);
	if (next === state) return;
	state = next;
	render();
	status("Item removed from the draft. Nothing was sent.");
	setText("reply", "Item removed from the draft. Nothing was sent.");
}

// An invalid entry leaves the draft unchanged and the render restores the value
// that was on screen, so a typo cannot save a bad quantity.
function setDraftRowQuantity(id, quantity, key) {
	if (busy || recording) return;
	const next = setRowQuantity(state, id, quantity, deviceCopy(), currentDetails(), key);
	if (next === state) { render(); return; }
	state = next;
	render();
	status("Quantity changed. Nothing was sent.");
	setText("reply", next.saved
		? "Quantity changed on screen. The draft matches the copy on this device again."
		: "Quantity changed on screen. Save the draft again.");
}

function packetCount(n) {
	return `${n} ${n === 1 ? "packet" : "packets"}`;
}

// A noted row is what the customer asked for (T33): visually distinct from an
// order line, never an editable item. The quantity is the count that was
// heard, shown as text — it is not bound to any pack. The Add affordance is
// the promotion path (T33): it starts the same catalog-add flow carrying the
// note's id, and on success the note graduates into the structured row.
function notedLine(row) {
	const line = document.createElement("li");
	line.className = "item noted";
	const tag = document.createElement("span");
	tag.className = "noted-tag";
	tag.textContent = "Noted";
	line.append(tag);
	const product = document.createElement("strong");
	product.textContent = row.name;
	line.append(product);
	const quantity = document.createElement("span");
	quantity.className = "quantity";
	quantity.textContent = row.quantity ? packetCount(row.quantity) : "";
	line.append(quantity);
	const add = document.createElement("button");
	add.type = "button";
	add.className = "row-add";
	add.textContent = "Add";
	add.setAttribute("aria-label", `Add ${row.name} to the catalog`);
	add.disabled = busy || recording || Boolean(state.pending);
	add.addEventListener("click", () => {
		if (busy || recording) return;
		state = promoteNotedRow(state, row.id);
		render();
		reply(`${row.name} catalog mein nahi hai. Add kar dun?`);
	});
	line.append(add);
	const remove = document.createElement("button");
	remove.type = "button";
	remove.className = "row-remove";
	remove.textContent = "Remove";
	remove.setAttribute("aria-label", `Remove the noted ${row.name}`);
	remove.disabled = busy || recording;
	remove.addEventListener("click", () => removeDraftRow(row.id));
	line.append(remove);
	return line;
}

function renderOrderItems(customer) {
	const {rows, pending} = state;
	const items = structuredRows(rows);
	const noted = rows.filter((row) => row.kind === "noted");
	const label = n => n === 1 ? "item" : "items";
	// Finding 189: replaceChildren destroys the focused control, so remember
	// where keyboard focus lived — the row's index in the item list, or the
	// pack-chip row — and restore it after the rebuild.
	const itemList = $("items");
	const focusInItems = itemList.contains(document.activeElement) ? document.activeElement : null;
	const focusItemsIndex = focusInItems ? [...itemList.children].indexOf(focusInItems.closest("li")) : -1;
	const actions = $("request-actions");
	const focusInActions = actions.contains(document.activeElement);
	// Noted rows (T33) are shown and removable but never counted as items.
	$("item-count").textContent = `${items.length} draft ${label(items.length)}${noted.length ? ` · ${noted.length} noted` : ""}`;
	$("pack-legend").hidden = !items.length;
	itemList.replaceChildren(
		...rows.map((r) =>
			r.kind === "noted"
				? notedLine(r)
				: r.kind === "return"
					? itemLine(r.name, `× ${packSize(r)}`, `Return · ${r.reason}${r.batch ? ` · ${r.batch}` : ""}`, {
						onRemove: () => removeDraftRow(r.id, rowKey(r)),
						onQuantity: { value: r.quantity, change: (quantity) => setDraftRowQuantity(r.id, quantity, rowKey(r)) },
					})
					: itemLine(r.name, `× ${packSize(r)}`, "", {
						onRemove: () => removeDraftRow(r.id, rowKey(r)),
						onQuantity: { value: r.quantity, change: (quantity) => setDraftRowQuantity(r.id, quantity, rowKey(r)) },
					}),
		),
	);
	const list = $("request-list");
	list.replaceChildren();
	actions.replaceChildren();
	if (pending?.kind === "choose-pack") {
		const {choices, quantity} = pending;
		list.append(itemLine(choices[0].name, packetCount(quantity), "Choose a pack size"));
		for (const choice of choices) {
			const button = document.createElement("button");
			button.type = "button";
			button.textContent = packSize(choice);
			// Finding 190: a bare "1 kg" chip is context-free for a reader.
			button.setAttribute("aria-label", `Choose ${packSize(choice)} pack for ${choices[0].name}`);
			button.disabled = busy || recording;
			button.addEventListener("click", () => handle(`${choice.pack} ${choice.unit}`));
			actions.append(button);
		}
	} else if (pending?.kind === "missing-quantity") {
		for (const r of pending.changes) list.append(itemLine(r.name, `${r.quantity} × ${packSize(r)}`));
		list.append(itemLine(pending.item.name, packSize(pending.item), "Quantity needed"));
	} else if (pending?.kind === "choose-pack-multi") {
		// T26 queue: staged items are resolved but not yet in the draft;
		// the current item gets the pack buttons, the rest wait their turn.
		for (const r of pending.staged) list.append(itemLine(r.name, `${r.quantity} × ${packSize(r)}`));
		const [current, ...rest] = pending.queue;
		if (current) {
			list.append(itemLine(current.name, packetCount(current.quantity), "Choose a pack size"));
			for (const choice of current.choices) {
				const button = document.createElement("button");
				button.type = "button";
				button.textContent = packSize(choice);
				button.setAttribute("aria-label", `Choose ${packSize(choice)} pack for ${current.name}`);
				button.disabled = busy || recording;
				button.addEventListener("click", () => handle(`${choice.pack} ${choice.unit}`));
				actions.append(button);
			}
		}
		for (const q of rest) list.append(itemLine(q.name, packetCount(q.quantity), "Pack size needed"));
	} else if (pending?.kind === "catalog-add" || pending?.kind === "catalog-add-pack") {
		list.append(itemLine(pending.name, packetCount(pending.quantity), pending.kind === "catalog-add-pack" ? "Pack size needed" : "Add to catalog?"));
	} else {
		for (const r of requestedItems) {
			list.append(itemLine(r.product, packetCount(r.quantity), r.supported ? "Pack size needed" : "Outside catalog · Pack size unknown", r.supported ? {} : {onAdd: () => startCatalogAdd(r.product, r.quantity)}));
		}
	}
	const n = list.childElementCount;
	$("request-summary").hidden = !n;
	$("request-disposition").hidden = Boolean(pending);
	const awaiting = pending?.kind === "choose-pack-multi" ? pending.queue.length : n;
	$("request-heading").textContent = pending ? `${awaiting} ${label(awaiting)} awaiting clarification` : `${n} requested ${label(n)}`;
	$("empty-items").hidden = Boolean(rows.length || n);
	$("empty-items").textContent = customer ? "Customer details can be saved without items." : "Speak or type to add your first item.";
	// Finding 189: hand focus back. The row at the same index (or the last
	// surviving row) takes it via its first control; a pack-chip focus lands
	// on the first chip while the panel lives, else the draft card — which
	// already carries tabindex="-1" as the draft-status anchor target.
	if (focusItemsIndex >= 0) {
		const row = itemList.children[Math.min(focusItemsIndex, itemList.children.length - 1)];
		(row?.querySelector("button, input") ?? row ?? itemList).focus();
	} else if (focusInActions) {
		const chip = actions.checkVisibility() ? actions.querySelector("button") : null;
		(chip ?? $("order-card")).focus();
	}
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
  // The stop control follows playback only, so it stays available while the
  // rest of the screen waits for the reply.
  $("stop-reply").hidden = !speaking;
  $("undo-delete").disabled = busy || recording;
  $("delete-all").setAttribute("aria-expanded", String(deleteAllArmed));
  const list = $("customer-list");
  // Finding 189: the chip rebuild destroys the focused chip; remember where
  // focus lived so it can return to the same or successor chip.
  const focusInList = list.contains(document.activeElement)
    ? [...list.children].indexOf(document.activeElement)
    : -1;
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
  if (focusInList >= 0) {
    const target = list.children[Math.min(focusInList, list.children.length - 1)];
    (target ?? list).focus();
  }
  $("customer-storage-error").hidden = !storageError;
  $("restock-storage-error").hidden = customer || !restockStorageError;
  $("storage-reset").hidden = !(storageError || restockStorageError);
  // One block owns every data-reset action, and it appears only when a reset can
  // act: in customer mode, or on a storage error that needs the escape path.
  $("saved-data").hidden = !(customer || storageError || restockStorageError);
  // Finding 184: the hand-off block is device plumbing, not task content —
  // it appears only when there is a draft worth copying or exporting (rows,
  // or a customer draft with captured details), mirroring the saved-data gate.
  $("draft-handoff").hidden = !(state.rows.length > 0 || (customer && (currentCustomer.name || currentCustomer.note)));
  const observations = readObservations(localStorage);
  $("observations-block").hidden = observations.length === 0;
  $("observations-list").replaceChildren(...observations.map((word) => {
    const li = document.createElement("li");
    li.textContent = word;
    return li;
  }));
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
	// The fixed draft-status bar reads the same state as the badge (one state
	// lane): item count and the storage word, plus a pending-review cue. It is
	// not a live region, so it cannot become a second status channel.
	// The status bar reads the same derivation as the item count (one state
	// lane): structured items only, plus the noted count when notes exist.
	const statusItems = structuredRows(state.rows).length;
	const statusNotes = state.rows.length - statusItems;
	$("draft-status-text").textContent = `${statusItems} ${statusItems === 1 ? "item" : "items"}${statusNotes ? ` + ${statusNotes} noted` : ""} · ${state.saved ? "Saved on this device" : "Not saved"}${state.needsReadback ? " · Review pending" : ""}`;
	$("save").disabled = !!state.pending || busy || recording || (!customer && restockStorageError) || (customer && storageError);
	$("review-readback").hidden = !state.needsReadback || !!state.pending || busy || recording;
}
let speechRetries = 0, speechRetryTimer = null, checkingSpeech = false;
// Finding 119: why replies fall back to the browser voice, counted by reason
// only (never reply text) so the split-voice decision (74) can be sized.
const voiceFallbacks = createFallbackCounter();
let lastReplyText = "";
// Operator diagnostic only (finding 119): reason counts, never reply text.
window.__bolKeMangaoVoiceFallbacks = () => voiceFallbacks.snapshot();
// The card has one visible state line (#status). The provider line is
// reference text outside the help disclosure (finding 112: which engine will
// receive audio is a consent fact, visible before recording), still not a
// live region, and still written only when the text changes, because the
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
    cloudFallbackAvailable = cloud_fallback === true;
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
    cloudFallbackAvailable = false;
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
$("retry-cloud").addEventListener('click', async () => {
  const audio = lastMicAudio;
  lastMicAudio = null;
  lastMicTranscript = null;
  $("retry-cloud").hidden = true;
  if (!audio || busy) return;
  busy = true;
  status("Cloud se dobara sun rahe hain…");
  render();
  try {
    const response = await fetch("/api/transcribe", {method: "POST", headers: {"Content-Type": "application/octet-stream", "X-Bol-Force-Cloud": "1"}, body: audio, signal: AbortSignal.timeout(80000)});
    const result = await response.json();
    if (!response.ok || !result.text) throw new Error(result.error || "Cloud transcription failed.");
    busy = false;
    await handle(result.text);
  } catch (error) {
    busy = false;
    failVoice(`${error.message || "Cloud transcription failed."} Use the transcript field or try again.`);
  }
});
// Finding 44: a long reply must not lock the screen. Stop resolves the turn as
// not played, so the on-screen review stays open and Save stays reachable.
$("stop-reply").addEventListener("click", () => { if (stopSpeaking) stopSpeaking(); });
refreshSpeechProvider();
// Finding 97, Option A (Council 3: the first attempt at this listener never
// read storage and destroyed the copies it meant to rebuild — reverted, then
// re-implemented through the canonical helpers). A cross-tab change rebuilds
// this tab only when it has no unsaved work; otherwise one honest line, and
// nothing is touched. The decision itself is storageRefreshPlan() in
// copy-sync.js, unit-tested without a browser.
function adoptStoredCustomers(records) {
	const previousUid = currentCustomer.uid;
	customers.length = 0;
	for (const order of records) customers.push({...order, state: {...order.state}});
	if (!customers.length) customers.push(makeCustomer());
	currentCustomer = customers.find((order) => order.uid === previousUid) || customers[0];
	drafts.customer = currentCustomer;
	requestedItems = [];
	if (mode === "customer") {
		// Sync the sheet inputs too: render() never writes them, so an adopted
		// rename would otherwise be overwritten by the next keystroke's stale
		// input value under a now-current snapshot. Transcript/heard/reply are
		// reset with the sheet, as selectCustomer() does, so they cannot
		// describe the pre-adopt draft.
		state = currentCustomer.state;
		$("customer-name").value = currentCustomer.name;
		$("customer-note").value = currentCustomer.note;
		$("transcript").value = "";
		setText("heard", "Your words will appear here.");
		setText("reply", openingReply(state, "customer"));
	} else {
		$("customer-name").value = currentCustomer.name;
		$("customer-note").value = currentCustomer.note;
	}
	deviceCopies.clear();
	// Seed the restock copy from storage, not memory: this tab's in-memory
	// restock state can be unsaved-empty while storage still holds a row.
	// The error flag and snapshot are reconciled with that same read.
	try {
		const stored = readRestock(localStorage);
		restockSnapshot = stored.snapshot;
		restockStorageError = false;
		// Adopt the stored restock state itself too: syncing only the snapshot
		// would let this tab's stale memory draft pass the save guard and
		// overwrite the other tab's restock (review round 3).
		restockState = stored.state;
		drafts.restock.state = stored.state;
		if (mode === "restock") state = stored.state;
		seedCopies(deviceCopies, {
			restockSaved: stored.snapshot !== null,
			restockState: stored.state,
			customers: records,
		});
	} catch {
		restockStorageError = true;
		seedCopies(deviceCopies, {restockSaved: false, restockState: drafts.restock.state, customers: records});
	}
}
window.addEventListener("storage", (event) => {
	if (storageError) return;
	const plan = storageRefreshPlan({
		key: event.key,
		customerKey: keys.customer,
		busy,
		recording,
		unsaved: hasUnsavedWork(drafts.restock.state, customers) || Boolean(undoEntry),
	});
	if (plan === "ignore") return;
	if (plan === "notify") {
		status("Saved orders changed in another tab. This draft is preserved here; copy its text before reloading.");
		return;
	}
	try {
		const loaded = readCustomerStorage(localStorage, keys);
		storedSnapshot = loaded.snapshot;
		storedCustomers = loaded.records;
		adoptStoredCustomers(storedCustomers);
		render();
	} catch {
		storageError = true;
		status("Draft preserved. Customer storage changed in another tab and could not be read; reload to sync.");
		render();
	}
});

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
// Noted rows carry their captured Devanagari form (T33 completion): the map
// that lets a noted name speak in the local voice instead of demoting.
function notedSpokenWords(rows) {
	const words = {};
	for (const row of rows || [])
		if (row.kind === "noted" && row.devanagari) words[row.name] = row.devanagari;
	return words;
}

function reply(text, requiresReadback = false, speechText = text) {
	// Runtime names speak from captured Devanagari forms (finding 168, OD-L
	// option (a)): the catalog's own forms, plus noted rows' captured forms.
	// Catalog entries win so curated pronunciations are never overridden.
	const catalogWords = { ...notedSpokenWords(state.rows), ...spokenCatalogWords() };
	lastReplyText = text;
	setText("reply", text);
	if (!$("spoken-replies").checked) {
		state = settleReadback(state, requiresReadback, false);
		status(requiresReadback ? "Spoken replies are off. Review the draft on screen and confirm before saving." : "Spoken replies are off. Read the reply on screen.");
		render();
		return;
	}
	if (readbackTimer) clearTimeout(readbackTimer);
	if ("speechSynthesis" in window) speechSynthesis.cancel();
	speaking = true;
	busy = true;
	render();
	status("Playing reply…");
	let finished = false,
		usedFallback = false,
		fallbackStarted = false,
		objectUrl = null,
		playingAudio = null;
	const done = (played = false, stopped = false) => {
		if (finished) return;
		finished = true;
		if (readbackTimer) clearTimeout(readbackTimer);
		readbackTimer = null;
		if ("speechSynthesis" in window) speechSynthesis.cancel();
		if (playingAudio && !playingAudio.ended) playingAudio.pause();
		if (objectUrl) URL.revokeObjectURL(objectUrl);
		speaking = false;
		stopSpeaking = null;
		busy = false;
		state = settleReadback(state, requiresReadback, played);
		status(playbackStatus({ played, requiresReadback, usedFallback, stopped }));
		render();
	};
	// A stop is a reply that was not played. That keeps the readback open, which
	// is honest: the user did not hear the change and must review it on screen.
	stopSpeaking = () => done(false, true);
	const fallback = (reason) => {
		if (finished || fallbackStarted) return;
		fallbackStarted = true;
		voiceFallbacks.record(reason);
		usedFallback = true;
		// Fallback speech owns the timer from here: arm the playback watchdog
		// (replacing any synthesis-wait timer) so browser speech is neither
		// truncated by a fetch deadline nor double-counted when it expires.
		armTimer(watchdogMs, () => done());
		if (!("speechSynthesis" in window)) return done();
		const utter = new SpeechSynthesisUtterance(toHindiSpeech(speechText, catalogWords) || speechText);
		utter.lang = "hi-IN";
		utter.rate = 0.9;
		utter.onend = () => done(true);
		utter.onerror = () => done(false);
		speechSynthesis.speak(utter);
	};
	const watchdogMs = Math.max(12000, text.length * 220);
	const armTimer = (ms, onTimeout) => {
		if (readbackTimer) clearTimeout(readbackTimer);
		readbackTimer = setTimeout(() => {
			if ("speechSynthesis" in window) speechSynthesis.cancel();
			onTimeout();
		}, ms);
	};
	// Two phases (review blocker): synthesis wait gets its own 31 s budget —
	// past the server's 25 s upstream timeout — counted as speak-failed if it
	// expires; the playback watchdog arms only when audio actually starts, so
	// a slow-but-valid synthesis is not killed by the playback deadline. The
	// finished guard stops a late play() resolution re-arming after Stop.
	const armFetchTimer = () => armTimer(31000, () => {
		if (fallbackStarted) return;
		fallback("speak-failed");
	});
	const armWatchdog = () => {
		if (finished || fallbackStarted) return;
		armTimer(watchdogMs, () => done());
	};
	armFetchTimer();
	const spoken = toHindiSpeech(speechText, catalogWords);
	if (!spoken) {
		fallback("unmapped");
		return;
	}
	// Finding 118: the client wait must outlast the server's 25 s upstream
	// timeout, or slow local synthesis demotes to the browser voice by
	// timeout alone. The watchdog re-arms when playback actually starts, so
	// fetch wait does not consume the playback window.
	fetch("/api/speak", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ text: spoken }),
		signal: AbortSignal.timeout(30000),
	})
		.then((response) => {
			if (!response.ok) throw new Error("Local voice unavailable");
			return response.blob();
		})
		.then((blob) => {
			if (finished || fallbackStarted) return;
			objectUrl = URL.createObjectURL(blob);
			const audio = new Audio(objectUrl);
			playingAudio = audio;
			audio.onended = () => done(true);
			audio.onerror = () => fallback("speak-failed");
			const playResult = audio.play();
			if (playResult && typeof playResult.then === "function") {
				playResult.then(armWatchdog, () => fallback("speak-failed"));
			} else {
				armWatchdog();
			}
		})
		.catch(() => fallback("speak-failed"));
}

async function handle(text) {
	// Hands-free navigation (12 Dec 2026): stop works even mid-reply; mode
	// switches and a new customer order need an idle turn, like their buttons.
	let nav = voiceNavigation(text);
	if (nav === "stop-reply" && stopSpeaking) {
		stopSpeaking();
		return;
	}
	if (busy || recording) {
		status("Please wait until the current turn finishes.");
		return;
	}
	// Finding 130: mode switches and a new order need an idle turn — while a
	// clarification is pending, the answer comes first, so mode nav falls
	// through to the parser (which re-asks and keeps the pending).
	if (state.pending && (nav === "customer" || nav === "restock" || nav === "new-customer")) nav = null;
	requestedItems = [];
	setText("heard", text || "No speech captured");
	if (nav === "customer" || nav === "restock") {
		switchMode(nav);
		return;
	}
	if (nav === "new-customer") {
		if (mode !== "customer") switchMode("customer");
		const order = makeCustomer();
		customers.push(order);
		selectCustomer(order);
		return;
	}
	if (nav === "repeat-reply") {
		if (lastReplyText) reply(lastReplyText);
		else status("Abhi kuch sunane ko nahi hai. Pehle kuch boliye.");
		return;
	}
	if (nav === "help") {
		$("voice-help").open = true;
		reply("Bolo jaise: chai 100 gram ke 4 packet likho. Draft sunne ke liye bolo: list sunao. Save ke liye bolo: save karo.");
		return;
	}
	if (mode === "customer") {
		const selectedUid = voiceCustomerSelect(text, customers);
		if (selectedUid && selectedUid !== currentCustomer.uid) {
			const order = customers.find((c) => c.uid === selectedUid);
			if (order) {
				selectCustomer(order);
				return;
			}
		}
	}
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
      			      const updated = applyCustomerDetails(currentCustomer, details, deviceCopy());
      customers.splice(0, customers.length, ...replaceCustomerOrder(customers, updated));
      currentCustomer = updated;
      drafts.customer = updated;
      state = updated.state;
      $(details.field === "name" ? "customer-name" : "customer-note").value = details.value;
      render();
      reply(details.field === "name"
        ? (details.truncated ? `Naam likh liya. Comma ke baad wala naam nahi liya: ${details.truncated}. Screen par check karein.` : "Naam likh liya. Screen par check karein.")
        : "Note likh liya. Screen par check karein.");
      return;
    }
  }
	const result = processCommand(state, text, {
		hasCustomerDetails: mode === 'customer' && Boolean(currentCustomer.name.trim() || currentCustomer.note.trim()),
		deviceCopy: deviceCopy(),
		currentDetails: currentDetails(),
	});
	state = result.state;
	if (result.observed) recordObservation(localStorage, result.observed);
	if (result.catalogAdded && !persistCatalog(localStorage))
		status("Item added for this session only — it could not be saved on this device.");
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
        deviceCopies.written(copyKey(), savedCopy({mode, state, customer: currentCustomer}));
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
	const catalogWords = { ...notedSpokenWords(state.rows), ...spokenCatalogWords() };
	reply(result.reply, result.changed, toHindiSpeech(result.reply, catalogWords) ? result.reply : (result.speech || result.reply));
	if (result.changed || state.pending || requestedItems.length) {
		const summary = $("request-summary").hidden ? $("order-items") : $("request-summary");
		summary.scrollIntoView({block: "nearest"});
	}
	return result;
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
  clearMicRetry();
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
  undoEntry = {record, saved, timer: setTimeout(() => { clearUndo(); status("Undo ka samay khatam ho gaya."); }, 10000)};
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
    deviceCopies.forget(record.uid);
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
    if (entry.saved) {
      await withDraftLock(navigator.locks, () => writeCustomers(restoreCustomerOrder(storedCustomers, record)));
      deviceCopies.written(record.uid, savedCopy({mode: "customer", state: record.state, customer: record}));
      // Finding 134: storage now equals the record, so recompute its badge
      // word against the copy just written instead of trusting the stale flag.
      record.state = {...record.state, saved: recordMatches(record.state.rows, record, deviceCopies.read(record.uid))};
    }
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
  clearMicRetry();
  busy = true;
  render();
  try {
    await withDraftLock(navigator.locks, () => {
      clearCustomerStorage(localStorage, keys);
      clearRestock(localStorage);
      clearObservations(localStorage);
    });
    storedSnapshot = null;
    storedCustomers = [];
    storageError = false;
    restockSnapshot = null;
    restockStorageError = false;
    restockState = initialState();
    drafts.restock = {state: restockState};
    deviceCopies.clear();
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
async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      // A clipboard write can wait on a permission prompt with no answer.
      // A bounded wait keeps the button from doing nothing at all.
      const copied = await Promise.race([
        navigator.clipboard.writeText(text).then(() => true, () => false),
        new Promise((resolve) => setTimeout(() => resolve(false), 800)),
      ]);
      if (copied) return true;
    }
  } catch { /* fall through to the select-and-copy path */ }
  const field = $("recovery-text");
  field.value = text;
  const details = field.closest("details");
  if (details) details.open = true;
  field.focus();
  field.select();
  try { return document.execCommand?.("copy") === true; } catch { return false; }
}

async function copyRecoveryText() {
  const field = $("recovery-text");
  const button = $("copy-recovery");
  const copied = await copyTextToClipboard(field.value);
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

// Finding 114: the owner hands a finished draft onward; this app never sends
// it. Copy and download are user-initiated, import replaces saved records
// only after validation and an explicit confirm, under the same draft lock
// and snapshot guards as Save.
async function copyDraftText() {
  const text = formatDraftForRecovery({mode, state, name: currentCustomer.name, note: currentCustomer.note, heard: $("heard").textContent});
  const copied = await copyTextToClipboard(text);
  setText("handoff-status", copied
    ? "Draft text copied. Paste it wherever you choose; nothing was sent by this app."
    : "Copy is not available here. The draft text below is selected; copy it by hand.");
}

function exportSavedDrafts() {
  // Finding 133: export the device's stored bytes, freshly read — never this
  // tab's possibly-stale in-memory view after a cross-tab change.
  let freshCustomers, freshRestock;
  try {
    freshCustomers = readCustomerOrders(localStorage.getItem(keys.customer), null);
    const rawRestock = localStorage.getItem(restockKey);
    freshRestock = rawRestock ? JSON.parse(rawRestock) : null;
  } catch {
    setText("handoff-status", "Saved drafts could not be read on this device, so nothing was downloaded. Use “Delete saved data” below if storage is unreadable.");
    return;
  }
  const data = {
    app: "bol-ke-mangao",
    version: 1,
    customers: JSON.parse(serializeCustomerOrders(freshCustomers)),
    restock: freshRestock,
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type: "application/json"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "bol-ke-mangao-saved-drafts.json";
  link.click();
  URL.revokeObjectURL(url);
  setText("handoff-status", "Saved drafts downloaded. The file holds saved names and notes; keep it private.");
}

async function importSavedDrafts(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if (busy || recording || undoEntry || hasUnsavedWork(drafts.restock.state, customers)) {
    setText("handoff-status", "Save, delete, or copy unsaved work in this tab first — importing replaces saved records and would discard it.");
    return;
  }
  if (file.size > 1024 * 1024) {
    setText("handoff-status", "That file is larger than 1 MB, so it was not read. Nothing was imported.");
    return;
  }
  let parsed;
  try {
    parsed = parseSavedDraftExport(await file.text());
  } catch {
    setText("handoff-status", "That file is not a valid Bol Ke Mangao saved-drafts file. Nothing was imported.");
    return;
  }
  const restockClause = parsed.restock
    ? " and the restocking draft will be replaced"
    : ". The restocking draft on this device will be kept unchanged";
  if (!confirm(`Replace the saved customer orders on this device with ${parsed.customers.length} order(s) from this file${restockClause}? Nothing is sent anywhere.`)) return;
  if (parsed.restock && restockStorageError) {
    setText("handoff-status", "Import refused: the saved restocking draft could not be read on this device. Nothing was overwritten.");
    return;
  }
  // Re-check after the awaits above: work typed while the file was read (or
  // while the confirm was open) must not be discarded by the adopt below.
  if (busy || recording || undoEntry || hasUnsavedWork(drafts.restock.state, customers)) {
    setText("handoff-status", "Import refused: unsaved work appeared in this tab while the file was opening. Save or copy it first. Nothing was imported.");
    return;
  }
  busy = true;
  render();
  let rolledBack = true;
  try {
    await withDraftLock(navigator.locks, () => {
      // Finding 135: the two-key write-and-rollback sequence lives in one
      // testable place (applySavedDraftImport) — behaviorally tested, not
      // just statically pinned.
      applySavedDraftImport(localStorage, keys, parsed, { customers: storedSnapshot, restock: restockSnapshot });
      storedSnapshot = localStorage.getItem(keys.customer);
      storedCustomers = readCustomerOrders(storedSnapshot, null);
      restockSnapshot = localStorage.getItem(restockKey);
    });
  } catch (error) {
    rolledBack = error?.rolledBack !== false;
    busy = false;
    render();
    setText("handoff-status", rolledBack
      ? "Import refused: saved data changed or is unavailable. Nothing was overwritten."
      : "Import failed partway and could not be fully rolled back. Reload the page before saving anything.");
    return;
  }
  busy = false;
  clearUndo();
  if (parsed.restock) {
    restockState = initialState(parsed.restock);
    drafts.restock.state = restockState;
    if (mode === "restock") state = restockState;
  }
  adoptStoredCustomers(storedCustomers);
  render();
  setText("handoff-status", `Imported ${parsed.customers.length} customer order(s)${parsed.restock ? " and the restocking draft" : ""}. Nothing was sent anywhere.`);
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
$("copy-draft").addEventListener("click", copyDraftText);
$("export-drafts").addEventListener("click", exportSavedDrafts);
$("import-drafts-btn").addEventListener("click", () => $("import-drafts").click());
$("import-drafts").addEventListener("change", importSavedDrafts);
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
  clearMicRetry();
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
    // A typed name or note follows the same rule as a spoken one: compare the
    // whole record with the device copy of that record.
    const updated = editCustomerField(deviceCopies, {...currentCustomer, state}, field, event.target.value);
    customers.splice(0, customers.length, ...replaceCustomerOrder(customers, updated));
    currentCustomer = updated;
    drafts.customer = updated;
    state = updated.state;
    render();
  });
}
$("use").addEventListener("click", async () => {
  const value = $("transcript").value;
  const applied = await handle(value);
  if (applied && !applied.changed && !applied.state.pending && !applied.requestedItems?.length && cloudFallbackAvailable && lastMicAudio && value === lastMicTranscript)
    $("retry-cloud").hidden = false;
});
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
  clearMicRetry();
  // Finding 132: re-check the provider at every attempt so a container
  // recreated mid-session cannot leave a stale consent line on screen.
  refreshSpeechProvider();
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
      lastMicAudio = audio;
      $("retry-cloud").hidden = true;
      if (!audio.size) return failVoice("No audio was recorded. Please try again.");
      busy = true;
      render();
      status("Transcribing your recording…");
      try {
        const response = await fetch("/api/transcribe", {method:"POST", headers:{"Content-Type":"application/octet-stream"}, body:audio, signal:AbortSignal.timeout(80000)});
        const result = await response.json();
        if (response.status === 422 && result.error?.startsWith("No clear sound detected")) {
          busy = false;
          return failVoice("No clear sound detected. Choose your physical microphone, then check that the input level moves as you speak. You can also use the transcript field.", "mic-device");
        }
        if (!response.ok || !result.text) throw new Error(result.error || "No speech was recognized.");
        busy = false;
        if (needsTranscriptReview(result, limitReached)) {
          lastMicTranscript = result.text;
          setText("heard", result.text);
          $("transcript").value = result.text;
          status(transcriptReviewMessage(result, limitReached));
          focusTranscript();
          render();
          return;
        }
        lastMicTranscript = result.text;
        const applied = await handle(result.text);
        if (applied && !applied.changed && !applied.state.pending && !applied.requestedItems?.length && cloudFallbackAvailable && lastMicAudio)
          $("retry-cloud").hidden = false;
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
