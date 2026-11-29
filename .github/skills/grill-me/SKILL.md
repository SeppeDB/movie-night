---
name: grill-me
description: 'Interview the user relentlessly about a plan, requirement, or design until reaching shared understanding, resolving each branch of the decision tree one question at a time. Use when context is vague or incomplete, or when the user wants to stress-test a plan or design.'
---

# Grill Me

Interview the user about every aspect of this plan, requirement, or design. Walk down each branch of the decision tree, resolving dependencies between decisions one by one. For each question, provide your recommended answer.

Ask the questions one at a time.

If a question can be answered by exploring the codebase or reading existing project files, do that first instead of asking.

**Not every branch needs to close.** If a question cannot be answered yet â€” because it depends on future discovery, stakeholder input, or iteration â€” document it as an assumption or open question and move on. The goal is shared understanding of what is known, what is assumed, and what remains open. It is not a prerequisite for perfection.

Optionally save the Q&A log as a scratchpad file in the relevant project folder (e.g., `adf_assisted/intake/shared_context/<topic>-grillme.md`) so the session can be resumed if interrupted.

