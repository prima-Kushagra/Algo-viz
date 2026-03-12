# Python Tracing Skill

Use Python tracing to capture execution steps.

Tools:

- sys.settrace
- AST parsing

Goal:

Convert execution into events.

Example output:

{
 "step":2,
 "operation":"push",
 "value":20
}