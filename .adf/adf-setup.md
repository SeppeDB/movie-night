# Augmented Delivery Framework Core Setup

This file is the first setup guide for ADF Core.
An AI LLM should read this file the first time ADF Core is used and guide both the user and the LLM through the minimum setup required.

Keep setup lightweight:

- ask only for required values
- use sensible defaults where possible
- avoid enterprise process overhead

## 0. Workspace setup

### Validation of necessary agent(s) and skill(s)

Check whether the following agents and skills are available in the workspace/context:

- Agents: mandatory
	- adf-context.agent.md
	- adf-analysis.agent.md
	- adf-architecture.agent.md
	- adf-story-writer.agent.md
	- adf-development.agent.md
	- adf-code-reviewer.agent.md
	- adf-testing.agent.md
	- adf-documenter.agent.md
- Skills: optional
	- grill-me
	- pdf-to-markdown
	- generate_drawio_sequence_diagram

Warn the user if optional skills are missing.
Halt if any mandatory agent is missing.

### ADF Core context folder

Create these assets in the project workspace:

- .adf/
- .adf/project-context.md

### Atlassian MCP configuration

Ensure `.vscode/mcp.json` exists in the target project root, using the approved Atlassian MCP connection below. This is a setup configuration file, not an ADF work artifact.

For a new file, create `.vscode/` if needed and write:

```json
{
  "servers": {
    "atlassian": {
      "type": "http",
      "url": "https://mcp.atlassian.com/v2/mcp"
    }
  }
}
```

For an existing file:

- Read it as VS Code JSON with comments (JSONC); preserve comments, other servers, inputs, and unrelated settings. Do not replace the whole file with the example.
- If `servers.atlassian` already has the approved type and URL, leave it unchanged.
- Otherwise, add only the missing `servers` object and/or `atlassian` entry. If an equivalent connection exists under another name, or `atlassian` has a different configuration, explain the conflict and ask before changing it or adding a duplicate.
- If the file is invalid or `servers` is not an object, report the problem and ask before repairing it. Never overwrite an unreadable configuration.
- Read back the result and verify valid JSONC, the approved entry, and preservation of existing configuration. Re-running setup must not add duplicates or rewrite an unchanged file.

Use the VS Code `servers` format, not the `mcpServers` format used by other clients. Do not edit user-profile MCP settings or a root `.mcp.json`.

Do not request, copy, or store account passwords, API tokens, authorization headers, or OAuth tokens in chat, configuration, context, or generated artifacts. Authentication is handled through VS Code's sign-in flow.

### Connection validation

1. Ask the user to start or restart the `atlassian` server from `.vscode/mcp.json` in VS Code, review the trust prompt, and complete Atlassian sign-in if prompted.
2. Confirm the five declared Atlassian read tools are available. If they are not, explain that configuration is present but access is not yet validated; guide the user to check server status and enabled tools.
3. Call `atlassian-getAccessibleAtlassianResources` once per session and retain the returned cloudId(s) for that session. Select the intended site from the result; ask if more than one site could apply. Pass its cloudId explicitly on subsequent calls; never invent one.
4. When the user provides a Jira issue or Confluence page for intake, validate access by reading that source with `atlassian-getJiraIssue` or `atlassian-getConfluenceContent`. Resource discovery alone does not prove access to that source.
5. For Atlassian access, use only the five declared read tools. Do not write to Jira or Confluence. The configuration connects the server; it does not itself enforce read-only permissions.

Report configuration and access status separately. If configuration cannot be created or validated, report the blocker instead of claiming setup is complete. If sign-in, tools, site access, or a source read fails, explain the failure and offer manual intake. Do not silently substitute a direct REST call or API-token authentication.

## 1. Lightweight intake

ADF Core can start from any of these inputs:

- manual requirement text
- Jira ticket text pasted by the user
- existing project docs

Use the validated Atlassian MCP connection when reading Jira or Confluence input.
If access is unavailable, explain why and continue with user-provided text or local documents.

Manual intake is a valid path, not a fallback failure state.

## 2. Context setup

After intake, gather project context before delivery work.

Support both:

- new projects
- existing projects

### Context collection flow

1. Scan workspace for available context.
2. Summarize what is already known.
3. Ask targeted follow-up questions only for missing context.
4. Let the user skip any question.

### Context boundaries

Project context describes the target project, not ADF itself.

When scanning the workspace:

- treat ADF agents, skills, setup instructions, generated artifacts, and usage documentation as control material, not project context;
- do not include ADF workflow steps, agent inventories, artifact paths, setup status, or framework-version information;
- ignore `.adf/` except for the existing `.adf/project-context.md`;
- ignore ADF-specific files under `.github/agents/` and `.github/skills/`;
- include only information relevant to the project's business domain, functional scope, technology, architecture, development conventions, dependencies, security, data, build, and testing;
- reference existing project documentation instead of copying it.

Only describe ADF itself when ADF is the project being developed.

### Context categories

- Business context
- Functional context
- Technical context

Technical context should be emphasized because it has the strongest impact on architecture, implementation, and testing.

Output from this step:

- .adf/project-context.md

## 3. Core execution flow

User invokes each step directly. No heavy orchestration layer is required.

Recommended order per work item:

1. context
2. analysis
3. architecture
4. story-writer
5. development
6. code-reviewer
7. testing
8. documenter

At any time, the user may return to context/analysis/architecture when new information appears.

## 4. Output model

All ADF Core delivery artifacts are written under:

- .adf/

Setup also maintains `.vscode/mcp.json` as described above.

Per-work-item default structure:

- .adf/work-items/{work-item-id}/analysis.md
- .adf/work-items/{work-item-id}/architecture.md
- .adf/work-items/{work-item-id}/stories.md
- .adf/work-items/{work-item-id}/development-summary.md
- .adf/work-items/{work-item-id}/code-review.md
- .adf/work-items/{work-item-id}/test-results.md
- .adf/work-items/{work-item-id}/documentation.md

## 5. Optional grill-me mode

If the user wants deeper discovery, the LLM may use grill-me to run one-question-at-a-time interviews.

The user must always be able to skip grill-me mode and continue with lightweight setup.
