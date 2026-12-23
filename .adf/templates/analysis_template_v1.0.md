# Analysis

> This document captures the functional analysis for a work item within the Augmented Delivery Framework.
>
> The analysis describes **what the system must support and why**, without prescribing technical implementation details unless these are explicit constraints.
>
> The document must provide sufficient clarity for downstream architecture, story creation, implementation, and testing.
>
> Do not invent missing requirements. Unresolved matters must be recorded under **Open Questions & Decisions**.

---

## 1. Purpose & Scope

Describe why this analysis exists and define the functional boundaries of the work being analysed.

This section should allow a reader to understand the problem space without needing to inspect implementation details.

### Naming Conventions

This section defines the naming conventions used throughout this analysis document.

The objective is to ensure that domain concepts, rules, capabilities, events, and requirements are named consistently and can be referenced unambiguously across analysis, architecture, stories, implementation, and testing.

| Item | Naming Convention | Meaning |
| --- | --- | --- |
| Domain Entity | `PascalCase` singular noun, e.g. `Customer`, `Order`, `Invoice` | Represents a distinct business concept or persistent domain object. Entity names should describe what the object *is*, not how it is technically stored. |
| Attribute | `camelCase`, e.g. `firstName`, `createdAt`, `isActive` | Represents a single piece of information belonging to a domain entity. Names should reflect functional meaning rather than technical implementation. |
| Boolean Attribute | Prefer `is...`, `has...`, `can...`, or another explicit boolean form, e.g. `isActive`, `hasConsent` | Represents a true/false condition. The name should make the meaning of `true` immediately understandable. |
| Enumeration | `PascalCase`, e.g. `CustomerStatus`, `OrderType` | Represents a predefined set of allowed functional values. |
| Enumeration Value | `UPPER_SNAKE_CASE`, e.g. `ACTIVE`, `SUSPENDED`, `CANCELLED` | Represents one allowed value within an enumeration. |
| Functional Capability | Verb-based name in `PascalCase`, e.g. `SuspendCustomer`, `ApproveOrder` | Represents a meaningful business action or capability provided by the system. |
| Business Rule | `BR-<AREA>-<NNN>`, e.g. `BR-CUSTOMER-001` | Represents a rule that governs business behaviour or determines whether a functional action is allowed or valid. |
| Business Invariant | `INV-<AREA>-<NNN>`, e.g. `INV-ORDER-001` | Represents a rule that must remain true for a domain object or aggregate to be considered functionally valid. |
| Alternative Flow | `AF-<AREA>-<NNN>`, e.g. `AF-CUSTOMER-002` | Represents a meaningful deviation from the normal functional flow of a capability. |
| Business Event | Past-tense business fact in `PascalCase`, e.g. `CustomerCreated`, `OrderCancelled` | Represents something meaningful that has already happened in the business domain. |
| Integration | `INT-<AREA>-<NNN>`, e.g. `INT-ORDER-001` | Identifies a functional dependency or information exchange with an external system or process. |
| Non-Functional Requirement | `NFR-<CATEGORY>-<NNN>`, e.g. `NFR-PERF-001`, `NFR-SEC-002` | Represents a measurable quality requirement such as performance, availability, security, recoverability, or observability. |
| Open Question | `OQ-<NNN>`, e.g. `OQ-003` | Identifies an unresolved functional question that must not be answered through assumption. |
| Decision | `DEC-<NNN>`, e.g. `DEC-004` | Identifies a resolved analysis decision that materially affects scope, behaviour, or interpretation. |
| Role | `UPPER_SNAKE_CASE`, e.g. `USER`, `MANAGER`, `ADMIN` | Represents a functional authorization role used to determine which actors may perform specific capabilities. |

### General Naming Guidelines

- Use business terminology consistently throughout the document.
- Prefer names from the project's ubiquitous language where such terminology exists.
- Avoid implementation-specific terminology unless it represents an explicit constraint or established architectural decision.
- Avoid abbreviations unless they are widely understood within the domain.
- Use singular names for domain entities.
- Use verbs for capabilities and actions.
- Use past tense for business events, because an event represents something that has already occurred.
- Identifiers such as `BR-*`, `INV-*`, `NFR-*`, and `OQ-*` must remain stable once referenced by downstream artefacts.
- Do not reuse an identifier for a different concept after it has been assigned.
- Names should describe functional meaning rather than technical mechanism.

### 1.1 Purpose

Describe the purpose of this analysis and the business problem, opportunity, or capability it addresses.

Keep this concise and outcome-oriented.

Expected format:

- one or more short paragraphs;
- describe the intended business outcome;
- avoid implementation details.

### 1.2 Business Objective

Describe the business objective that the analysed functionality supports.

Where possible, explain what value is expected to be created or what problem is expected to be solved.

### 1.3 In Scope

List the capabilities, processes, data, behaviours, or actors that are included in this analysis.

Use a bullet list.

### 1.4 Out of Scope

Explicitly list functionality or concerns that may appear related but are not part of this analysis.

This section is important to prevent downstream agents or developers from expanding the scope based on assumptions.

Use a bullet list.

### 1.5 Actors & Stakeholders

Identify the functional actors and relevant stakeholders.

For each actor, briefly describe their responsibility or interest in the analysed functionality.

Recommended format:

| Actor / Stakeholder | Description |
| --- | --- |
| `<name>` | `<functional responsibility or interest>` |

Do not describe technical components as actors.

### 1.6 Assumptions

List assumptions on which the analysis depends.

Only include assumptions that materially affect the analysis.

Assumptions must not silently replace missing requirements.

### 1.7 Constraints

Describe known constraints that restrict possible solutions or behaviour.

Examples include:

- legal or regulatory constraints;
- mandatory organisational policies;
- fixed external system behaviour;
- mandated compatibility requirements;
- explicitly imposed technical constraints.

Do not introduce preferred technical solutions as constraints unless they have already been decided elsewhere.

### 1.8 Dependencies

Describe functional dependencies on other work items, systems, processes, or organisational decisions.

Where identifiers exist, reference them explicitly.

### 1.9 Source Material

Reference relevant source material used during the analysis.

Examples:

- requirements;
- business documentation;
- workshop notes;
- ADRs;
- existing system behaviour;
- legislation or policy documents.

---

## 2. Domain Model

Describe the business concepts, persistent information, relationships, and lifecycle rules required by the analysed functionality.

The domain model should describe the **meaning of the data**, not the persistence technology used to store it.

Avoid database-specific terminology such as tables, columns, indexes, or SQL unless these are explicit constraints.

---

### 2.1 Domain Overview

Provide a concise overview of the main domain concepts involved in the analysis and how they relate to each other.

This section should help the reader understand the domain before examining individual entities.

Where useful, include a simple conceptual relationship representation.

Example:

```text
Customer 1 --- 0..n Order
Order    1 --- 1..n OrderLine
Product  1 --- 0..n OrderLine
```

This is a conceptual model and must not prescribe implementation technology.

---

### 2.2 Persistent Entities

Describe each persistent domain entity separately.

Use one subsection per entity.

---

#### 2.2.x `<Entity Name>`

##### Functional Purpose

Explain what the entity represents within the business domain and why the system must retain it.

Do not merely restate the entity name.

Prefer a definition such as:

> Represents a uniquely identifiable customer that can place orders and receive invoices.

over:

> Stores customer information.

##### Attributes

Describe all functionally relevant attributes.

Use the following format:

| Attribute | Type | Required | Default | Constraints | Functional Meaning |
| --- | --- | ---: | --- | --- | --- |
| `<name>` | `<functional type>` | Yes / No | `<value or —>` | `<rules>` | `<business meaning>` |

Guidelines:

- **Attribute**: use a meaningful domain-oriented name.
- **Type**: describe the logical type, such as String, Integer, Decimal, Boolean, Date, DateTime, UUID, or named enumeration.
- **Required**: indicate whether a value must exist.
- **Default**: specify a functional default where one exists.
- **Constraints**: describe limits such as minimum, maximum, format, uniqueness, allowed values, or immutability.
- **Functional Meaning**: explain what the attribute means in the business domain.

Do not specify physical database data types.

##### Relationships

Describe relationships to other domain entities.

For each relationship, specify:

- related entity;
- cardinality;
- whether the relationship is mandatory;
- functional ownership where relevant;
- lifecycle dependency where relevant.

Recommended format:

| Related Entity | Relationship | Mandatory | Functional Meaning |
| --- | --- | ---: | --- |
| `<entity>` | `1 : 0..n` | Yes / No | `<meaning>` |

##### Lifecycle

Describe the relevant lifecycle or states of the entity when applicable.

Example:

```text
DRAFT → ACTIVE → SUSPENDED → CLOSED
```

Describe which transitions are allowed and any functional conditions attached to them.

Do not introduce states that are merely technical processing states unless they have business meaning.

##### Business Invariants

List rules that must always remain true for the entity.

Use stable identifiers.

Example:

```text
INV-CUSTOMER-001
An ACTIVE customer must have at least one verified contact method.
```

Business invariants must describe permanent domain rules rather than individual use-case steps.

---

## 3. Functional Capabilities

Describe the functional behaviour that the system must provide.

Use one subsection per independently meaningful business capability.

Capabilities should describe observable business behaviour and not implementation components.

---

### 3.x `<Capability Name>`

#### Objective

Describe what the capability achieves and why it exists.

Focus on the desired functional outcome.

#### Capability Trigger

Describe what causes the capability to start.

Possible triggers include:

- user action;
- external request;
- scheduled business event;
- receipt of information from another system;
- domain event.

Describe the trigger functionally rather than technically.

#### Actors

Identify the actors involved in initiating, participating in, or receiving the outcome of the capability.

#### Authorization

Describe who is permitted to perform the capability and under which conditions.

Recommended format:

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `<role>` | Yes / No | `<additional restrictions>` |

Authorization rules should describe functional access requirements.

Do not describe authentication protocols or security framework configuration here.

#### Preconditions

List conditions that must already be true before the capability can successfully execute.

Use a bullet list or individually identified rules where traceability is useful.

#### Functional Flow

Describe the normal successful functional flow.

Use a numbered sequence.

Example:

1. The user selects a customer.
2. The system retrieves the current customer state.
3. The user provides a suspension reason.
4. The system validates the request.
5. The customer is suspended.
6. The action is recorded for audit purposes.

Describe observable behaviour.

Avoid describing controller calls, database operations, API endpoints, classes, queues, or other implementation mechanisms.

#### Alternative Flows

Describe meaningful deviations from the normal flow.

Give each alternative flow a stable identifier.

Example:

```text
AF-001 — Customer already suspended

If the customer is already suspended, no state change occurs and the actor is informed that the requested state already applies.
```

Alternative flows may include:

- validation failures;
- conflicting state;
- missing information;
- unavailable external dependency;
- cancellation;
- duplicate requests.

#### Business Rules

List business rules that govern the capability.

Assign a stable identifier to every rule.

Example:

```text
BR-001
A CLOSED customer cannot be suspended.

BR-002
A suspension reason is mandatory.

BR-003
Only users with the MANAGER or ADMIN role may suspend a customer.
```

A business rule should normally express one independently testable rule.

#### Postconditions

Describe what must be true after successful completion of the capability.

Where relevant, also describe guarantees after unsuccessful completion.

Example:

- the customer status is SUSPENDED;
- the suspension reason is retained;
- the previous status can still be audited;
- no partial state change remains after a rejected request.

#### Limits

Describe explicit functional limits.

Examples:

- maximum number of items in a bulk operation;
- maximum allowed period;
- records that cannot be modified;
- maximum number of retries initiated by a user;
- restrictions based on lifecycle state.

Do not introduce arbitrary limits without a requirement or documented rationale.

---

## 4. Validation & Error Behaviour

Describe validation principles and functional error behaviour that apply across multiple capabilities.

Capability-specific validation may remain within the relevant capability section.

This section should avoid duplicating every business rule.

---

### 4.1 Validation Principles

Describe common validation behaviour.

Examples:

- mandatory information must be present before processing;
- invalid input must not result in partial state changes;
- validation feedback must identify the invalid information;
- business-rule violations must be distinguishable from technical failures.

---

### 4.2 Error Categories

Define functionally meaningful categories of failure where useful.

Example:

| Error Category | Meaning |
| --- | --- |
| VALIDATION_ERROR | Supplied information does not satisfy input rules |
| AUTHORIZATION_ERROR | Actor is not permitted to perform the action |
| NOT_FOUND | Requested business object does not exist |
| CONFLICT | Requested action conflicts with current state |
| BUSINESS_RULE_VIOLATION | A domain rule prevents execution |
| TECHNICAL_FAILURE | Execution failed for non-functional reasons |

These categories describe functional semantics and must not prescribe transport-level error codes.

---

### 4.3 Partial Failure Behaviour

Where operations affect multiple items or rely on external systems, describe how partial failures must be treated.

Specify whether operations are:

- all-or-nothing;
- partially successful;
- resumable;
- retryable;
- manually recoverable.

---

## 5. Security & Data Protection

Describe functional security, access, privacy, and audit requirements.

Focus on what must be protected and who may access it.

Technical security architecture belongs in the architecture documentation.

---

### 5.1 Authentication Requirements

Describe whether authentication is required and identify any relevant functional authentication expectations.

Do not prescribe protocols unless already constrained.

---

### 5.2 Authorization Model

Describe roles, permissions, ownership rules, organisational boundaries, or other functional access restrictions that apply across capabilities.

---

### 5.3 Sensitive Data

Identify information requiring special protection.

For each category, describe why it is sensitive and any functional restrictions on its use or visibility.

---

### 5.4 Audit Requirements

Describe which business actions must be auditable.

Where relevant, specify required audit information such as:

- actor;
- timestamp;
- action;
- affected object;
- previous value;
- new value;
- reason.

---

### 5.5 Data Retention & Deletion

Describe functional requirements concerning retention, archival, anonymisation, and deletion.

Reference legal or organisational rules where applicable.

---

## 6. Integrations & External Dependencies

Describe required functional interactions with systems or processes outside the analysed boundary.

Describe the information exchange and expected behaviour without prematurely defining the technical integration mechanism.

Use one subsection per integration.

---

### 6.x `<External System or Process>`

### Purpose

Explain why the interaction is required.

#### Direction

Specify the functional direction of information flow:

- inbound;
- outbound;
- bidirectional.

#### Integration Trigger

Describe when the interaction occurs.

#### Information Exchanged

Describe the business information that must be exchanged.

Do not define transport-specific payload structures unless already contractually fixed.

#### Expected Behaviour

Describe what the external interaction is expected to accomplish.

#### Failure Behaviour

Describe the required functional behaviour when the external dependency is unavailable or rejects the interaction.

#### Timing Expectations

Describe relevant functional expectations concerning:

- maximum acceptable waiting time;
- delayed processing;
- asynchronous completion;
- retry expectations.

Do not prescribe technical timeout or retry implementations.

---

## 7. Business Events

Identify meaningful events in the business domain.

A business event represents something that has happened and is relevant to other business behaviour.

Examples:

```text
CustomerCreated
CustomerSuspended
OrderConfirmed
PaymentReceived
```

For each event, describe:

| Event | Triggering Business Fact | Relevant Information | Potential Consumers |
| --- | --- | --- | --- |
| `<event>` | `<what happened>` | `<business information>` | `<interested actors or systems>` |

Do not assume that documenting a business event requires an event-driven technical architecture.

---

## 8. Non-Functional Requirements

Describe measurable quality expectations that affect the analysed functionality.

Where possible, requirements must be explicit and testable.

Assign stable identifiers to non-functional requirements.

Avoid vague formulations such as:

> The system must be fast.

Prefer measurable formulations such as:

> 95% of customer searches must complete within 2 seconds under normal production load.

---

### 8.1 Performance

Describe response-time or processing-time expectations.

Example:

```text
NFR-PERF-001
95% of customer searches must return a result within 2 seconds under normal production load.
```

Where possible, define:

- operation;
- expected response time;
- percentile or acceptable threshold;
- relevant load conditions.

---

### 8.2 Availability

Describe required service availability.

Specify the relevant period where applicable.

Example:

```text
NFR-AVL-001
The capability must provide 99.9% availability during defined business hours.
```

---

### 8.3 Capacity & Scalability

Describe expected volumes and relevant growth assumptions.

Examples:

- number of users;
- number of records;
- concurrent users;
- transactions per time unit;
- expected yearly growth.

These figures should represent functional expectations rather than technical sizing decisions.

---

### 8.4 Security

Describe cross-cutting security expectations not already covered by specific functional authorization rules.

---

### 8.5 Auditability

Describe expectations concerning traceability of actions and data changes.

---

### 8.6 Recoverability

Describe business expectations concerning failure recovery.

Examples:

- maximum acceptable data loss;
- maximum acceptable recovery duration;
- whether interrupted operations must be resumable.

---

### 8.7 Observability

Describe what must be observable from an operational or functional perspective.

Examples:

- failed processing must be identifiable;
- relevant operations must be traceable using a correlation identifier;
- operational staff must be able to determine why a transaction failed.

Do not prescribe specific monitoring products or logging frameworks.

---

### 8.8 Accessibility

Describe applicable accessibility requirements.

Reference relevant organisational or regulatory standards where known.

---

### 8.9 Additional Quality Requirements

Add other relevant quality attributes where needed.

Examples include:

- usability;
- maintainability constraints imposed by policy;
- localisation;
- compatibility;
- portability;
- regulatory compliance.

Only include subsections that materially apply to the analysed work.

---

## 9. Open Questions & Decisions

Record unresolved questions, required decisions, and conclusions reached during analysis.

Missing information must be recorded here rather than silently assumed.

Recommended format:

| ID | Question / Decision | Status | Decision / Answer | Owner |
| --- | --- | --- | --- | --- |
| OQ-001 | `<question>` | OPEN | — | `<owner if known>` |
| OQ-002 | `<question>` | RESOLVED | `<decision>` | `<owner if known>` |

Recommended statuses:

- `OPEN`
- `RESOLVED`
- `DEFERRED`
- `OUT_OF_SCOPE`

When a question is resolved, preserve the original question and record the decision rather than removing the entry.

If the decision materially affects another section of the analysis, update that section as well.

---

## 10. Traceability

Provide references between the analysis and its source requirements and downstream artefacts where available.

Traceability should make it possible to determine:

```text
Requirement
    ↓
Analysis
    ↓
Architecture
    ↓
Epic
    ↓
Story
    ↓
Implementation
    ↓
Test
```

Use stable identifiers throughout the analysis.

Recommended identifier conventions:

```text
ENT-xxx     Domain Entity
INV-xxx     Business Invariant
CAP-xxx     Functional Capability
BR-xxx      Business Rule
AF-xxx      Alternative Flow
INT-xxx     Integration
EVT-xxx     Business Event
NFR-xxx     Non-Functional Requirement
OQ-xxx      Open Question
```

The exact prefixes may be adapted to project conventions, but identifiers must remain stable once referenced by downstream artefacts.

Recommended format:

| Analysis ID | Source Requirement | Related Architecture | Related Epic / Story | Related Test |
| --- | --- | --- | --- | --- |
| `<ID>` | `<reference>` | `<reference>` | `<reference>` | `<reference>` |

Traceability references may initially be incomplete when downstream artefacts do not yet exist.

They should be enriched as the work progresses.

---

## Analysis Completion Guidelines

Before considering the analysis complete, verify that:

- the business objective and scope are explicit;
- all relevant domain entities are described;
- attributes have functional meanings and constraints;
- important entity lifecycles and invariants are captured;
- all required functional capabilities are described;
- business rules are independently identifiable and testable;
- authorization requirements are explicit;
- alternative and failure flows are considered;
- external dependencies are documented;
- relevant non-functional requirements are measurable where possible;
- unresolved matters are recorded as open questions;
- no missing requirement has been silently invented;
- implementation choices have not been introduced without an explicit constraint or prior architectural decision;
- sufficient information exists for architecture and story creation to continue.
