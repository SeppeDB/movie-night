# ADF Core - Augmented Delivery Framework

## What is ADF Core?

ADF Core is a lightweight, prompt-driven delivery flow that turns mixed requirements into architecture, stories, implementation, validation, and concise documentation.

It is intentionally lean and keeps user control at every step.

## How to start?

Follow this flow after placing the files in your workspace:

1. Setup ADF Core through this prompt:
	> Setup ADF Core by following the steps in `.adf/adf-setup.md`.
	> Setup creates or safely merges `.vscode/mcp.json` for the approved Atlassian MCP, preserving existing servers. Complete sign-in in VS Code when prompted; never supply API tokens in chat. If access cannot be validated, setup reports why and offers manual intake.
2. Add context
	> The setup process will guide this and produce `.adf/project-context.md`.
3. Choose or provide a `work-item-id` and requirement input.
4. Invoke agents in sequence for that work item:
	1. `analysis`
	2. `architecture`
	3. `story-writer`
	4. `development`
	5. `code-reviewer`
	6. `testing`
	7. `documenter`

## Output

Delivery artifacts go under `.adf/` by default. Setup also maintains the project MCP configuration in `.vscode/mcp.json`.

Per work item, outputs are placed in:

- `.adf/work-items/{work-item-id}/`

## User control and flow

You invoke each step directly.
There is no heavy orchestration or mandatory director layer in Core.

## Input flexibility

You can start from Jira text, manual requirement text, or existing project documentation.

All ADF Core agents declare the five Atlassian MCP read tools for resource discovery, Jira search and issue retrieval, and Confluence search and content retrieval. Direct access requires a configured, authenticated Atlassian MCP connection; tool declarations alone do not configure it.

## Context updates

At any time, call the `context` agent to refresh `.adf/project-context.md` when scope, architecture, or team constraints change.
