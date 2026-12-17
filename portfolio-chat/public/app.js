const log = document.getElementById("log");
const form = document.getElementById("form");
const input = document.getElementById("input");
const send = document.getElementById("send");
const chips = document.getElementById("chips");

// Conversation sent to the server: alternating user/assistant turns.
const history = [];

function addMessage(role, text) {
  const div = document.createElement("div");
  div.className = `msg ${role === "user" ? "user" : "bot"}`;
  div.textContent = text; // textContent, never innerHTML: model output is untrusted
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
  return div;
}

function setBusy(busy) {
  input.disabled = busy;
  send.disabled = busy;
  chips.querySelectorAll("button").forEach((b) => (b.disabled = busy));
}

async function ask(question) {
  question = question.trim();
  if (!question) return;
  chips.hidden = true;
  addMessage("user", question);
  history.push({ role: "user", content: question });
  setBusy(true);

  const bubble = addMessage("assistant", "");
  bubble.classList.add("typing");
  let answer = "";

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: history }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Request failed (${res.status})`);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      answer += decoder.decode(value, { stream: true });
      bubble.textContent = answer;
      log.scrollTop = log.scrollHeight;
    }
  } catch (e) {
    answer = answer || e.message || "Something went wrong. Please try again.";
    bubble.textContent = answer;
  } finally {
    bubble.classList.remove("typing");
    if (answer.trim()) {
      history.push({ role: "assistant", content: answer });
    } else {
      history.pop(); // drop the unanswered question so turns stay alternating
    }
    setBusy(false);
    input.focus();
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = input.value;
  input.value = "";
  ask(q);
});

chips.addEventListener("click", (e) => {
  if (e.target instanceof HTMLButtonElement) ask(e.target.textContent);
});
