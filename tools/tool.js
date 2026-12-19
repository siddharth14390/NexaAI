
const promptBox = document.getElementById("prompt");
const generateBtn = document.getElementById("generate");
const resultBox = document.getElementById("result");
const tabs = document.querySelectorAll(".tabs button");

let selectedMode = "Image Prompt";

tabs.forEach(button => {
  button.addEventListener("click", () => {
    tabs.forEach(tab => tab.classList.remove("active"));
    button.classList.add("active");
    selectedMode = button.dataset.mode;
  });
});

function makePrompt(text, mode) {
  const instructions = {
    "Image Prompt": `
Create a detailed AI image generation prompt.

Subject: ${text}

Include:
- Main subject and appearance
- Background and environment
- Lighting and atmosphere
- Camera angle and composition
- Art style and visual details
- High-quality output requirements

Return one polished image generation prompt.
`,
    "Writing Prompt": `
Act as an expert writer.

Topic: ${text}

Create a detailed writing prompt that specifies:
- Purpose and audience
- Tone and writing style
- Structure and headings
- Important details to include
- Desired length

Make the prompt clear and practical.
`,
    "Coding Prompt": `
Act as an experienced software developer.

Project: ${text}

Create a detailed coding prompt specifying:
- Required programming language
- Project features
- UI and design requirements
- Functionality
- Error handling
- Complete code requirements

Explain the expected result clearly.
`
  };

  return instructions[mode] || "Please select a mode.";
}

generateBtn.addEventListener("click", () => {
  const text = promptBox.value.trim();

  if (!text) {
    resultBox.textContent = "Please describe what you want to create!";
    return;
  }

  generateBtn.disabled = true;
  generateBtn.textContent = "Creating...";

  setTimeout(() => {
    const output = makePrompt(text, selectedMode);

    resultBox.textContent = output;

    let copyBtn = document.querySelector(".copy");

    if (!copyBtn) {
      copyBtn = document.createElement("button");
      copyBtn.className = "copy";
      resultBox.after(copyBtn);
    }

    copyBtn.textContent = "Copy Result";

    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(output);
        copyBtn.textContent = "Copied!";
      } catch {
        copyBtn.textContent = "Please copy manually";
      }
    };

    generateBtn.disabled = false;
    generateBtn.textContent = "Create Prompt";

  }, 300);
});
