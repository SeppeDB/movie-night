---
name: generate_drawio_sequence_diagram
description: 'Create or repair draw.io sequence diagrams using a proven XML-first method with stable lifelines, activation boxes, message edges, and validation steps. Use when asked to generate or fix a draw.io sequence diagram.'
---
# Generate Draw.io Sequence Diagram
Use this skill to create a draw.io sequence diagram that opens reliably in draw.io Desktop and matches UML sequence semantics.

## When To Use
- The user asks to create a new draw.io sequence diagram.
- The user asks to fix an existing sequence diagram XML.
- The user reports draw.io import/open errors for sequence diagrams.
- The user asks for precise timing/spacing and activation alignment.

## Outcome
Produce a valid .drawio XML file that:
- Opens in draw.io Desktop without parser/import errors.
- Uses lifelines, activation boxes, and message types consistently.
- Preserves message order and timeline readability.

## Golden Rules
1. Reuse the local repository style first.
- If there is an existing working sequence .drawio file, mirror its style and structural conventions.
2. Keep IDs stable.
- Use explicit IDs for lifelines, activations, and messages (for example `lfMQ`, `actMQ1`, `msg7`).
3. Prefer simple geometry.
- Use explicit `mxPoint` source/target points and avoid unnecessary complex routing.
4. Validate XML after each significant edit.
- XML validity is required, but not sufficient. Also sanity-check visual semantics.
5. Do not over-optimize too early.
- First get a minimal valid diagram open, then iterate on spacing and label placement.

## Proven File Skeleton
Start from this minimal skeleton and extend it.

```xml
<mxfile host="Electron" version="28.2.8">
  <diagram name="Sequence" id="seq">
    <mxGraphModel dx="1200" dy="760" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1400" pageHeight="900" background="#ffffff" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />

        <mxCell id="title" value="Example Sequence Diagram" style="text;html=1;align=center;fontSize=16;fontStyle=1;" parent="1" vertex="1">
          <mxGeometry x="60" y="10" width="1280" height="30" as="geometry" />
        </mxCell>

        <!-- Lifelines and activations go here -->
        <!-- Messages go here -->

      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

## Lifeline Pattern (Stable)
Use `shape=umlLifeline` and put activation boxes as children of that lifeline.

```xml
<mxCell id="lfServiceA" value=":service-a" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;dropTarget=0;collapsible=0;recursiveResize=0;outlineConnect=0;portConstraint=eastwest;newEdgeStyle={&quot;curved&quot;:0,&quot;rounded&quot;:0};" parent="1" vertex="1">
  <mxGeometry x="210" y="80" width="140" height="700" as="geometry" />
</mxCell>
<mxCell id="actServiceA1" value="" style="html=1;points=[[0,0,0,0,5],[0,1,0,0,-5],[1,0,0,0,5],[1,1,0,0,-5]];perimeter=orthogonalPerimeter;outlineConnect=0;targetShapes=umlLifeline;portConstraint=eastwest;newEdgeStyle={&quot;curved&quot;:0,&quot;rounded&quot;:0};" parent="lfServiceA" vertex="1">
  <mxGeometry x="65" y="120" width="10" height="140" as="geometry" />
</mxCell>
```

## Message Patterns

### 1) Found Message
Use a circle start arrow to indicate entry from outside the modeled context.

```xml
<mxCell id="msg1" value="1. external trigger" style="html=1;verticalAlign=bottom;startArrow=circle;startFill=1;endArrow=open;startSize=6;endSize=8;curved=0;rounded=0;entryX=0;entryY=0;entryDx=0;entryDy=5;entryPerimeter=0;" parent="1" source="lfExternal" target="actServiceA1" edge="1">
  <mxGeometry width="80" relative="1" as="geometry">
    <mxPoint x="100" y="160" as="sourcePoint" />
    <mxPoint x="302" y="160" as="targetPoint" />
  </mxGeometry>
</mxCell>
```

### 2) Synchronous Invocation
Use filled block arrow.

```xml
<mxCell id="msg2" value="2. call downstream" style="html=1;verticalAlign=bottom;startArrow=none;endArrow=block;endFill=1;startSize=6;endSize=8;curved=0;rounded=0;entryX=0;entryY=0;entryDx=0;entryDy=5;entryPerimeter=0;" parent="1" source="actServiceA1" target="actServiceB1" edge="1">
  <mxGeometry width="80" relative="1" as="geometry">
    <mxPoint x="302" y="230" as="sourcePoint" />
    <mxPoint x="462" y="230" as="targetPoint" />
  </mxGeometry>
</mxCell>
```

### 3) Self Call
Use `loopEdgeStyle`. Keep source and target on the same activation.

```xml
<mxCell id="self1" value="update local state" style="edgeStyle=loopEdgeStyle;html=1;verticalAlign=bottom;startArrow=none;endArrow=block;endFill=1;startSize=6;endSize=8;curved=0;rounded=0;" parent="1" source="actServiceB1" target="actServiceB2" edge="1">
  <mxGeometry width="80" relative="1" as="geometry">
    <mxPoint x="742" y="340" as="sourcePoint" />
    <mxPoint x="755" y="370" as="targetPoint" />
  </mxGeometry>
</mxCell>
```

### 4) Return/Event Publish
Use dashed line and open arrow.

```xml
<mxCell id="msg3" value="3. publish event" style="html=1;verticalAlign=bottom;startArrow=none;endArrow=open;dashed=1;startSize=6;endSize=8;curved=0;rounded=0;entryX=0;entryY=0;entryDx=0;entryDy=5;entryPerimeter=0;" parent="1" source="actServiceB1" target="actBus1" edge="1">
  <mxGeometry width="80" relative="1" as="geometry">
    <mxPoint x="642" y="410" as="sourcePoint" />
    <mxPoint x="462" y="410" as="targetPoint" />
  </mxGeometry>
</mxCell>
```

### 5) Async Trigger
Dashed with filled block arrow is acceptable when your team uses that convention.

```xml
<mxCell id="msg4" value="4. async trigger" style="html=1;verticalAlign=bottom;startArrow=none;endArrow=block;endFill=1;dashed=1;startSize=6;endSize=8;curved=0;rounded=0;entryX=0;entryY=0;entryDx=0;entryDy=5;entryPerimeter=0;" parent="1" source="actBus1" target="actServiceC1" edge="1">
  <mxGeometry width="80" relative="1" as="geometry">
    <mxPoint x="462" y="765" as="sourcePoint" />
    <mxPoint x="1212" y="765" as="targetPoint" />
  </mxGeometry>
</mxCell>
```

## Build Order (Recommended)
1. Add title and optional note.
2. Add all lifelines left-to-right.
3. Add primary activation boxes (`actX1`) for each receiving participant.
4. Add primary inter-lifeline messages in business order.
5. Add nested/self activations (`actX2`) and self-calls.
6. Add return/publish messages.
7. Tune spacing and activation heights.
8. Validate XML and review visual semantics.

## Spacing And Readability Rules
- Keep message Y positions monotonic and evenly spaced (for example every 60 to 90 px).
- Ensure each message Y intersects the sender and receiver activation time windows.
- Keep self-calls visually distinct (source/target Y should not be identical in rendered effect).
- Keep shared anchor X values consistent per lifeline to avoid off-grid arrows.

## Validation Checklist
Before finalizing:
1. XML parse check passes.
2. File opens in draw.io without conversion/import errors.
3. IDs are unique.
4. Message numbering is sequential and matches narrative.
5. Self-calls occur before corresponding publish/return events when business semantics require it.
6. Activation boxes cover all messages they send/receive.

## Common Failure Modes And Fixes

### Error: "Could no add object mxPoint"
Typical causes:
- Malformed `<Array as="points">` block.
- Invalid or misplaced `mxPoint` node.
- Broken edge geometry nesting.

Fix approach:
1. Remove non-essential waypoint arrays first.
2. Keep only `sourcePoint` and `targetPoint` until file opens.
3. Reintroduce loop waypoints only where needed.
4. Compare with a known-good local file and mirror its edge structure exactly.

### Diagram opens but arrows look wrong
- Normalize lifeline anchor X coordinates.
- Correct message Y to sit within activation ranges.
- Reduce custom edge options and use orthogonal/simple styles.

### Semantics drift during editing
- Re-read message list as a numbered scenario.
- Verify each step maps to one edge.
- Reconfirm ordering for critical steps (for example compute before publish).

## Practical Prompt Template
Use this when asked to create a sequence diagram:

1. Confirm scenario steps in numbered form.
2. Confirm participant names exactly as displayed.
3. Generate `.drawio` using this skill's patterns.
4. Validate XML.
5. Report any known visual caveats (if any) and exact file path.

## Do/Do Not
Do:
- Reuse stable local pattern.
- Keep structure explicit and simple.
- Iterate in small, verifiable edits.

Do not:
- Introduce large untested style changes mid-fix.
- Change participant names without user confirmation.
- Assume XML-valid means visually correct.
