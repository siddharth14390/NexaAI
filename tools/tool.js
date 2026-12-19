
const promptBox = document.getElementById("prompt");
const generateBtn = document.getElementById("generate");
const resultBox = document.getElementById("result");
const tabs = document.querySelectorAll(".tabs button");

let selectedMode =
  document.querySelector(".tabs button.active")?.dataset.mode ||
  "Generate";

tabs.forEach(button => {
  button.addEventListener("click", () => {
    tabs.forEach(tab => tab.classList.remove("active"));
    button.classList.add("active");
    selectedMode = button.dataset.mode;
  });
});

function makeDemoResult(text, mode) {
  const topic = text.trim();

  if (mode.includes("Summary")) {
    const sentences = topic.match(/[^.!?]+[.!?]?/g) || [topic];
    const limit = mode.includes("Short") ? 2 : 5;
    return "DEMO SUMMARY\n\n" +
      sentences.slice(0, limit).join(" ").trim();
  }

  if (mode === "Key Points") {
    const sentences = topic.match(/[^.!?]+[.!?]?/g) || [topic];
    return "KEY POINTS\n\n" +
      sentences.slice(0, 5).map(s => "• " + s.trim()).join("\n");
  }

  if (mode.includes("Prompt")) {
    return `You are an expert assistant.

Task: ${topic}

Instructions:
1. Give a clear and useful response.
2. Organise the answer with headings.
3. Include relevant examples.
4. Keep the language easy to understand.

Output: Provide a well-structured result.`;
  }

  if (mode === "Find a Bug") {
    return `CODING REVIEW DEMO

Code or problem provided:
${topic}

Next step:
Check the code's syntax, variable names,
logic and error messages.

Note: This demo does not execute or debug code.`;
  }

  if (mode === "Explain Code") {
    return `CODE EXPLANATION DEMO

You entered:
${topic}

To understand this code, identify:
• The programming language
• Variables and functions
• The order of operations
• The expected output

Real code analysis will be available after AI integration.`;
  }

  if (mode.includes("Quiz")) {
    return `QUIZ PREPARATION

Topic: ${topic}

1. Define the topic in your own words.
2. Write two important facts about it.
3. Give one real-life example.
4. Explain why it is important.

These are practice prompts, not automatically generated factual quiz questions.`;
  }

  if (mode.includes("Notes")) {
    return `NOTES TEMPLATE

Topic: ${topic}

• Meaning:
• Important points:
• Key terms:
• Examples:
• Quick revision:

Fill these sections with information from your textbook or trusted source.`;
  }

  if (mode.includes("Plan")) {
    return `YOUR PLAN TEMPLATE

Goal: ${topic}

1. Write down your main goal.
2. Break it into smaller tasks.
3. Set a time for each task.
4. Take short breaks.
5. Review your progress at the end.

Adjust the schedule to your available time.`;
  }

  return `WRITING DRAFT TEMPLATE

Topic: ${topic}

Introduction:
Introduce the topic and explain its purpose.

Main Content:
Add relevant facts, examples and details.

Conclusion:
Summarise the main idea in a clear way.

This is a starter draft, not an AI-generated final answer.`;
}

generateBtn.addEventListener("click", () => {
  const text = promptBox.value.trim();

  if (!text) {
    resultBox.textContent = "Please enter a topic or question first.";
    return;
  }

  generateBtn.disabled = true;
  generateBtn.textContent = "Generating...";

  setTimeout(() => {
    resultBox.textContent = makeDemoResult(text, selectedMode);

    const oldCopy = document.querySelector(".copy");
    if (oldCopy) oldCopy.remove();

    const copyBtn = document.createElement("button");
    copyBtn.className = "copy";
    copyBtn.textContent = "Copy Result";

    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(resultBox.textContent);
        copyBtn.textContent = "Copied!";
      } catch {
        copyBtn.textContent = "Copy not supported";
      }
    });

    resultBox.after(copyBtn);

    generateBtn.disabled = false;
    generateBtn.textContent = "Generate";
  }, 500);
});
