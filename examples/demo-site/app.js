const statusButton = document.querySelector("#status-button");
const statusOutput = document.querySelector("#status-output");
const demoForm = document.querySelector("#demo-form");
const formOutput = document.querySelector("#form-output");

statusButton?.addEventListener("click", () => {
  statusOutput.textContent = "Demo site is responding to safe local interaction.";
});

demoForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(demoForm);
  const note = String(data.get("note") || "").trim();
  formOutput.textContent = note
    ? `Preview only: ${note}`
    : "Preview only: empty note.";
});
